import { createHash } from "crypto";
import Decimal from "decimal.js";
import { EntityManager, In } from "typeorm";
import DatabaseConfig from "@/config/database";
import { Household } from "@/database/models/Household";
import { MealPlan } from "@/database/models/MealPlan";
import { MealPlanItem } from "@/database/models/MealPlanItem";
import { Recipe } from "@/database/models/Recipe";
import { ShoppingList } from "@/database/models/ShoppingList";
import { ShoppingListItem } from "@/database/models/ShoppingListItem";
import { allocateRecipe, loadInventory } from "@/module/ai/mealPlanAi.inventory";
import { recipeContextSelect } from "@/module/ai/mealPlanAi.context";
import { getShoppingHouseholdId } from "@/module/shoppingList/shoppingList.access";
import { withTransaction } from "@/shared/base/TransactionManager";
import { HouseholdStatusEnum, ShoppingListStatusEnum } from "@/shared/constants/enum";
import { ConflictError, ForbiddenError } from "@/shared/types/errors";
import { MealPlanRequirementsDto, MealPlanShoppingDto } from "./mealPlan.validator";

const PreciseDecimal = Decimal.clone({ precision: 60 });
const mealOrder: Record<string, number> = { breakfast: 0, lunch: 1, dinner: 2, snack: 3 };

type Requirement = {
  ingredientId: string;
  name: string;
  unitId: string;
  unitName: string;
  required: Decimal;
  available: Decimal;
  missing: Decimal;
  requiredUnknown: boolean;
  unknown: boolean;
  usedWithoutExpiry: boolean;
};

async function calculate(
  manager: EntityManager,
  householdId: string,
  input: MealPlanRequirementsDto,
) {
  const plan = await manager.findOne(MealPlan, {
    where: { householdId, startDate: input.weekStart },
    select: { id: true },
  });
  if (!plan) throw new ConflictError("Không tìm thấy thực đơn của gia đình trong tuần này");
  const items = await manager.find(MealPlanItem, {
    where: { mealPlanId: plan.id, id: In(input.itemIds) },
    select: { id: true, recipeId: true, date: true, mealType: true, servings: true },
  });
  if (items.length !== input.itemIds.length) {
    throw new ConflictError("Một hoặc nhiều món không còn thuộc thực đơn; vui lòng tải lại");
  }
  items.sort((a, b) => a.date.localeCompare(b.date) ||
    (mealOrder[a.mealType] ?? 99) - (mealOrder[b.mealType] ?? 99) || a.id.localeCompare(b.id));
  const recipeIds = [...new Set(items.map((item) => item.recipeId))];
  const recipes = await manager.find(Recipe, {
    where: { id: In(recipeIds) },
    select: {
      ...recipeContextSelect,
      ingredients: {
        ...recipeContextSelect.ingredients,
        isOptional: true,
        ingredient: { id: true, name: true, baseUnitId: true, baseUnit: { id: true, name: true } },
      },
    },
    relations: { ingredients: { ingredient: { baseUnit: true }, unit: true } },
  });
  if (recipes.length !== recipeIds.length) throw new ConflictError("Một công thức không còn khả dụng");
  const byRecipeId = new Map(recipes.map((recipe) => [recipe.id, recipe]));
  const optional = recipes.flatMap((recipe) => (recipe.ingredients ?? [])
    .filter((entry) => entry.isOptional)
    .map((entry) => ({
      id: entry.id,
      recipeName: recipe.name,
      ingredientName: entry.ingredient?.name ?? "Nguyên liệu không còn khả dụng",
    })))
    .sort((a, b) => a.id.localeCompare(b.id));
  const optionalIds = new Set(optional.map((entry) => entry.id));
  if (input.optionalIngredientIds.some((id) => !optionalIds.has(id))) {
    throw new ConflictError("Nguyên liệu tùy chọn đã thay đổi; vui lòng tải lại");
  }
  const included = new Set(input.optionalIngredientIds);
  const inventory = await loadInventory(manager, householdId, recipes);
  const today = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Ho_Chi_Minh" }).format(new Date());
  const requirements = new Map<string, Requirement>();
  const warnings: string[] = [];
  let incomplete = false;

  for (const item of items) {
    const recipe = byRecipeId.get(item.recipeId);
    if (!recipe) throw new ConflictError("Công thức không còn khả dụng");
    if (!recipe.ingredients?.length) {
      incomplete = true;
      warnings.push(`Công thức "${recipe.name}" không có nguyên liệu; chưa thể tính đầy đủ.`);
      continue;
    }
    for (const entry of [...recipe.ingredients].sort((a, b) => a.id.localeCompare(b.id))) {
      if (entry.isOptional && !included.has(entry.id)) continue;
      const ingredient = entry.ingredient;
      if (!ingredient?.baseUnitId || !ingredient.baseUnit?.name) {
        incomplete = true;
        warnings.push(`Một nguyên liệu của "${recipe.name}" thiếu đơn vị cơ sở; chưa thể tính đầy đủ.`);
        continue;
      }
      let total = requirements.get(entry.ingredientId);
      if (!total) {
        total = {
          ingredientId: entry.ingredientId, name: ingredient.name,
          unitId: ingredient.baseUnitId, unitName: ingredient.baseUnit.name,
          required: new PreciseDecimal(0), available: new PreciseDecimal(0),
          missing: new PreciseDecimal(0), requiredUnknown: false, unknown: false,
          usedWithoutExpiry: false,
        };
        requirements.set(entry.ingredientId, total);
      }
      const oneIngredient = Object.assign(new Recipe(), recipe, { ingredients: [entry] });
      const [result] = allocateRecipe(oneIngredient, item.servings, item.date < today ? today : item.date, inventory);
      const rate = entry.unitId ? inventory.rates.get(`${entry.ingredientId}:${entry.unitId}`) : undefined;
      if (!rate || result.required === null) total.requiredUnknown = true;
      else total.required = total.required.plus(new PreciseDecimal(result.required).mul(rate));
      if (result.available !== null && rate) total.available = total.available.plus(new PreciseDecimal(result.available).mul(rate));
      if (result.missing !== null && rate) total.missing = total.missing.plus(new PreciseDecimal(result.missing).mul(rate));
      if (result.status === "unknown") {
        total.unknown = true;
        inventory.blockedIngredients.add(entry.ingredientId);
      }
      total.usedWithoutExpiry ||= result.usedWithoutExpiry;
    }
  }

  const ingredientIds = [...requirements.keys()];
  const existing = ingredientIds.length ? await manager.createQueryBuilder(ShoppingListItem, "item")
    .innerJoin("item.shoppingList", "list",
      "list.householdId = :householdId AND list.status IN (:...statuses) AND list.deletedAt IS NULL",
      { householdId, statuses: [ShoppingListStatusEnum.OPEN, ShoppingListStatusEnum.PARTIAL] })
    .leftJoin("item.unit", "unit")
    .select([
      "item.id", "item.shoppingListId", "item.ingredientId", "item.quantity", "item.isPurchased",
      "list.id", "list.name", "unit.id", "unit.name",
    ])
    .where("item.ingredientId IN (:...ingredientIds)", { ingredientIds })
    .orderBy("item.id", "ASC")
    .take(1001)
    .getMany() : [];
  if (existing.length > 1000) throw new ConflictError("Có quá nhiều món mua sắm liên quan; không thể hiển thị đầy đủ");

  const lines = [...requirements.values()].sort((a, b) => a.ingredientId.localeCompare(b.ingredientId))
    .map((line) => ({
      ingredientId: line.ingredientId, name: line.name, unitId: line.unitId, unitName: line.unitName,
      required: line.requiredUnknown ? null : line.required.toSignificantDigits(20).toString(),
      available: line.unknown ? null : line.available.toSignificantDigits(20).toString(),
      missing: line.unknown ? null : line.missing.toSignificantDigits(20).toString(),
      suggestedQuantity: line.unknown ? null : line.missing.toDecimalPlaces(2, Decimal.ROUND_CEIL).toString(),
      status: line.unknown ? "unknown" as const : line.missing.gt(0) ? "missing" as const : "enough" as const,
      usedWithoutExpiry: line.usedWithoutExpiry,
      existing: existing.filter((item) => item.ingredientId === line.ingredientId).map((item) => ({
        id: item.id, listId: item.shoppingListId ?? item.shoppingList?.id,
        listName: item.shoppingList?.name, quantity: String(item.quantity),
        unitName: item.unit?.name ?? "Không rõ đơn vị", isPurchased: item.isPurchased,
      })),
    }));
  if (items.some((item) => item.date < today)) {
    warnings.push("Món trong quá khứ được so với tồn hiện tại, không phản ánh tồn tại thời điểm đã qua.");
  }
  return { lines, optional, warnings, incomplete };
}

function revision(data: Awaited<ReturnType<typeof calculate>>): string {
  return createHash("sha256").update(JSON.stringify(data)).digest("hex");
}

export async function previewMealPlanRequirements(userId: string, input: MealPlanRequirementsDto) {
  const manager = DatabaseConfig.manager;
  const householdId = await getShoppingHouseholdId(manager, userId);
  const data = await calculate(manager, householdId, input);
  if (await getShoppingHouseholdId(manager, userId) !== householdId) {
    throw new ConflictError("Gia đình đã thay đổi; vui lòng thử lại");
  }
  return { ...data, revision: revision(data) };
}

export async function createMealPlanShoppingList(userId: string, input: MealPlanShoppingDto) {
  return withTransaction(async (manager) => {
    const householdId = await getShoppingHouseholdId(manager, userId, true);
    const household = await manager.findOne(Household, {
      where: { id: householdId, isActive: true, status: HouseholdStatusEnum.ACTIVE },
      select: { id: true },
      lock: { mode: "pessimistic_write" },
    });
    if (!household) throw new ForbiddenError("Hộ gia đình không hoạt động");
    const existing = await manager.findOne(ShoppingList, {
      where: { householdId, creatorId: userId, tempId: input.requestId },
      select: { id: true, name: true, description: true, shoppingDate: true },
    });
    if (existing) {
      const saved = await manager.find(ShoppingListItem, {
        where: { shoppingListId: existing.id },
        select: { ingredientId: true, quantity: true },
      });
      const matches = saved.length === input.items.length &&
        new Set(saved.map((item) => item.ingredientId)).size === saved.length && saved.every((item) => {
        const requested = input.items.find((line) => line.ingredientId === item.ingredientId);
        return requested && new PreciseDecimal(item.quantity).eq(requested.quantity);
      });
      if (existing.name !== input.name || existing.description !== "Tạo từ thực đơn" ||
          existing.shoppingDate !== input.shoppingDate || !matches) {
        throw new ConflictError("Mã yêu cầu đã được sử dụng hoặc danh sách đã thay đổi");
      }
      return { id: existing.id };
    }
    const data = await calculate(manager, householdId, input);
    if (revision(data) !== input.revision) {
      throw new ConflictError("Thực đơn, tồn kho hoặc danh sách mua đã thay đổi; vui lòng kiểm tra lại");
    }
    if (data.incomplete) {
      throw new ConflictError("Công thức chưa đủ dữ liệu để tạo danh sách mua sắm");
    }
    const missing = new Map(data.lines.filter((line) => line.status === "missing")
      .map((line) => [line.ingredientId, line]));
    for (const item of input.items) {
      if (!missing.has(item.ingredientId)) {
        throw new ConflictError("Nguyên liệu không còn thuộc danh sách thiếu");
      }
    }
    const list = await manager.save(ShoppingList, manager.create(ShoppingList, {
      householdId, creatorId: userId, tempId: input.requestId, name: input.name,
      shoppingDate: input.shoppingDate, description: "Tạo từ thực đơn",
    }));
    for (const item of input.items) {
      const line = missing.get(item.ingredientId);
      if (!line) throw new ConflictError("Nguyên liệu không còn thuộc danh sách thiếu");
      await manager.save(ShoppingListItem, manager.create(ShoppingListItem, {
        shoppingListId: list.id, ingredientId: item.ingredientId, unitId: line.unitId,
        quantity: item.quantity, totalPrice: 0, isPurchased: false, creatorId: userId,
      }));
    }
    return { id: list.id };
  });
}
