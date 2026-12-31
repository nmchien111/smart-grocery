import Decimal from "decimal.js";
import { EntityManager, In, MoreThan } from "typeorm";
import { FridgeItem } from "@/database/models/FridgeItem";
import { Recipe } from "@/database/models/Recipe";
import { Unit } from "@/database/models/Unit";
import { FridgeItemStatusEnum } from "@/shared/constants/enum";
import { ConflictError } from "@/shared/types/errors";

const PreciseDecimal = Decimal.clone({ precision: 60 });

type Lot = {
  ingredientId: string;
  unitId: string;
  quantity: Decimal;
  expiryDate: string | null;
};

export type Inventory = { lots: Lot[]; rates: Map<string, Decimal>; blockedIngredients: Set<string>; blockedAll: boolean };

export type IngredientAvailability = {
  ingredientName: string;
  unitName: string | null;
  required: string | null;
  available: string | null;
  missing: string | null;
  status: "enough" | "missing" | "unknown";
  usedWithoutExpiry: boolean;
};

const key = (ingredientId: string, unitId: string) => `${ingredientId}:${unitId}`;

function positive(value: Decimal.Value): Decimal | null {
  try {
    const number = new PreciseDecimal(value);
    return number.isFinite() && number.gt(0) ? number : null;
  } catch {
    return null;
  }
}

export async function loadInventory(manager: EntityManager, householdId: string, recipes: Recipe[]): Promise<Inventory> {
  const ingredients = recipes.flatMap((recipe) => recipe.ingredients ?? []);
  const ingredientIds = [...new Set(ingredients.map((item) => item.ingredientId))];
  if (!ingredientIds.length) return { lots: [], rates: new Map(), blockedIngredients: new Set(), blockedAll: false };
  const [fridge, units] = await Promise.all([
    manager.find(FridgeItem, {
      where: { householdId, ingredientId: In(ingredientIds), status: FridgeItemStatusEnum.AVAILABLE, quantity: MoreThan(0) },
      select: { id: true, ingredientId: true, unitId: true, quantity: true, expiryDate: true },
      order: { id: "ASC" },
      take: 2001,
    }),
    manager.find(Unit, {
      where: { ingredientId: In(ingredientIds) },
      select: { ingredientId: true, unitId: true, conversionRate: true },
    }),
  ]);
  if (fridge.length > 2000) throw new ConflictError("Có quá 2000 lô liên quan; không thể tính tồn đầy đủ");
  const rates = new Map<string, Decimal>();
  for (const item of ingredients) {
    if (item.ingredient?.baseUnitId) rates.set(key(item.ingredientId, item.ingredient.baseUnitId), new PreciseDecimal(1));
  }
  for (const unit of units) {
    const rate = positive(unit.conversionRate);
    if (unit.ingredientId && unit.unitId && rate) {
      const rateKey = key(unit.ingredientId, unit.unitId);
      if (rates.has(rateKey)) throw new ConflictError("Quy đổi đơn vị bị trùng; cần đối soát");
      rates.set(rateKey, rate);
    }
  }
  const lots = fridge.map((item) => {
    const quantity = positive(item.quantity);
    if (!quantity) throw new ConflictError("Số lượng trong kho không hợp lệ");
    const rate = rates.get(key(item.ingredientId, item.unitId));
    return {
      ingredientId: item.ingredientId,
      unitId: item.unitId,
      quantity: rate ? quantity.mul(rate) : quantity,
      expiryDate: item.expiryDate ? item.expiryDate.toISOString().slice(0, 10) : null,
    };
  }).sort((a, b) => (a.expiryDate ?? "9999-12-31").localeCompare(b.expiryDate ?? "9999-12-31"));
  return { lots, rates, blockedIngredients: new Set(), blockedAll: false };
}

export function copyInventory(inventory: Inventory): Inventory {
  return { rates: inventory.rates, lots: inventory.lots.map((lot) => ({ ...lot })), blockedIngredients: new Set(inventory.blockedIngredients), blockedAll: inventory.blockedAll };
}

export function allocateRecipe(recipe: Recipe, servings: number, date: string, inventory: Inventory): IngredientAvailability[] {
  const entries = [...(recipe.ingredients ?? [])].sort((a, b) => a.id.localeCompare(b.id));
  if (!entries.length) inventory.blockedAll = true;
  return entries.map((entry) => {
    const unknown: IngredientAvailability = {
      ingredientName: entry.ingredient?.name ?? "Nguyên liệu không còn khả dụng",
      unitName: entry.unit?.name ?? null,
      required: null,
      available: null,
      missing: null,
      status: "unknown",
      usedWithoutExpiry: false,
    };
    const amount = positive(entry.quantity);
    const recipeServings = positive(recipe.servings);
    const rate = entry.unitId ? inventory.rates.get(key(entry.ingredientId, entry.unitId)) : undefined;
    if (inventory.blockedAll || inventory.blockedIngredients.has(entry.ingredientId)) return unknown;
    if (!entry.ingredient || !entry.unit || !amount || !recipeServings || !rate) {
      inventory.blockedIngredients.add(entry.ingredientId);
      return unknown;
    }

    const required = amount.mul(servings).div(recipeServings);
    let remaining = required.mul(rate);
    let unknownStock = false;
    let usedWithoutExpiry = false;
    for (const lot of inventory.lots) {
      if (lot.ingredientId !== entry.ingredientId || (lot.expiryDate && lot.expiryDate < date) || lot.quantity.lte(0)) continue;
      const lotRate = inventory.rates.get(key(lot.ingredientId, lot.unitId));
      if (!lotRate) {
        unknownStock = true;
        continue;
      }
      if (remaining.lte(0)) continue;
      const used = remaining.lte(lot.quantity) ? remaining : lot.quantity;
      lot.quantity = lot.quantity.minus(used);
      remaining = remaining.minus(used);
      if (!lot.expiryDate && used.gt(0)) usedWithoutExpiry = true;
    }
    const available = required.minus(remaining.div(rate));
    const uncertain = remaining.gt(0) && unknownStock;
    return {
      ingredientName: entry.ingredient.name,
      unitName: entry.unit.name,
      required: required.toString(),
      available: available.toString(),
      missing: uncertain ? null : remaining.div(rate).toString(),
      status: remaining.lte(0) ? "enough" : uncertain ? "unknown" : "missing",
      usedWithoutExpiry,
    };
  });
}
