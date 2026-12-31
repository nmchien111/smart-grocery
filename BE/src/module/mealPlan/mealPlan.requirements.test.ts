import "reflect-metadata";
import { beforeEach, describe, expect, it, jest } from "@jest/globals";
import { EntityManager } from "typeorm";
import DatabaseConfig from "@/config/database";
import { FridgeItem } from "@/database/models/FridgeItem";
import { Household } from "@/database/models/Household";
import { MealPlan } from "@/database/models/MealPlan";
import { MealPlanItem } from "@/database/models/MealPlanItem";
import { Recipe } from "@/database/models/Recipe";
import { ShoppingList } from "@/database/models/ShoppingList";
import { ShoppingListItem } from "@/database/models/ShoppingListItem";
import { Unit } from "@/database/models/Unit";
import { getShoppingHouseholdId } from "@/module/shoppingList/shoppingList.access";
import { withTransaction } from "@/shared/base/TransactionManager";
import { createMealPlanShoppingList, previewMealPlanRequirements } from "./mealPlan.requirements";
import { MealPlanRequirementsSchema, MealPlanShoppingSchema } from "./mealPlan.validator";

jest.mock("@/config/database", () => ({ __esModule: true, default: { manager: {} } }));
jest.mock("@/shared/base/TransactionManager", () => ({ withTransaction: jest.fn() }));
jest.mock("@/module/shoppingList/shoppingList.access", () => ({ getShoppingHouseholdId: jest.fn() }));

describe("meal plan shopping requirements", () => {
  const input = {
    weekStart: "2099-01-05", itemIds: ["meal-a", "meal-b"], optionalIngredientIds: [] as string[],
  };
  const ingredient = { id: "egg", name: "Trứng", baseUnitId: "piece", baseUnit: { id: "piece", name: "quả" } };
  const recipe = {
    id: "recipe", name: "Món trứng", servings: 2,
    ingredients: [
      { id: "line-a", ingredientId: "egg", unitId: "piece", quantity: 3, isOptional: false, ingredient, unit: { id: "piece", name: "quả" } },
      { id: "line-b", ingredientId: "egg", unitId: "piece", quantity: 1, isOptional: true, ingredient, unit: { id: "piece", name: "quả" } },
    ],
  };
  let stockUnit = "box";
  let stockQuantity = 1;
  let stockExpiry = "2099-01-06T00:00:00Z";
  let includeBothItems = true;
  const query = {
    innerJoin: jest.fn().mockReturnThis(),
    leftJoin: jest.fn().mockReturnThis(),
    select: jest.fn().mockReturnThis(),
    where: jest.fn().mockReturnThis(),
    orderBy: jest.fn().mockReturnThis(),
    take: jest.fn().mockReturnThis(),
    getMany: jest.fn<() => Promise<object[]>>().mockResolvedValue([{
      id: "shopping-item", shoppingListId: "other-list", ingredientId: "egg", quantity: 100,
      isPurchased: false, shoppingList: { id: "other-list", name: "Danh sách cũ" }, unit: { name: "quả" },
    }]),
  };
  const manager = {
    findOne: jest.fn<(entity: unknown, options: { where: Record<string, unknown> }) => Promise<object | null>>(),
    find: jest.fn<(entity: unknown, options: object) => Promise<object[]>>(),
    createQueryBuilder: jest.fn(() => query),
    create: jest.fn((_entity: unknown, data: object) => data),
    save: jest.fn(async (entity: unknown, data: object) =>
      entity === ShoppingList ? { ...data, id: "new-list" } : { ...data, id: "new-item" }),
  };

  beforeEach(() => {
    jest.clearAllMocks();
    stockUnit = "box";
    stockQuantity = 1;
    stockExpiry = "2099-01-06T00:00:00Z";
    includeBothItems = true;
    Object.assign(DatabaseConfig.manager, manager);
    jest.mocked(getShoppingHouseholdId).mockResolvedValue("household-a");
    jest.mocked(withTransaction).mockImplementation(async (callback) =>
      callback(manager as unknown as EntityManager));
    manager.findOne.mockImplementation(async (entity, options) => {
      if (entity === Household) return { id: "household-a" };
      if (entity === MealPlan && options.where.householdId === "household-a") return { id: "plan-a" };
      return null;
    });
    manager.find.mockImplementation(async (entity) => {
      if (entity === MealPlanItem) {
        const items = [
          { id: "meal-a", recipeId: "recipe", date: "2099-01-05", mealType: "lunch", servings: 2 },
          { id: "meal-b", recipeId: "recipe", date: "2099-01-06", mealType: "dinner", servings: 2 },
        ];
        return includeBothItems ? items : items.slice(0, 1);
      }
      if (entity === Recipe) return [recipe];
      if (entity === FridgeItem) return [{
        id: "lot", ingredientId: "egg", unitId: stockUnit, quantity: stockQuantity,
        expiryDate: new Date(stockExpiry),
      }];
      if (entity === Unit) return [{ ingredientId: "egg", unitId: "box", conversionRate: "4" }];
      return [];
    });
  });

  it("does not allocate a lot to a meal after its expiry date", async () => {
    stockExpiry = "2099-01-05T00:00:00Z";
    const result = await previewMealPlanRequirements("user-a", input);
    expect(result.lines[0]).toMatchObject({ required: "6", available: "3", missing: "3" });
  });

  it("scales portions and allocates converted stock once without subtracting other shopping lists", async () => {
    const result = await previewMealPlanRequirements("user-a", input);
    expect(result.lines[0]).toMatchObject({
      required: "6", available: "4", missing: "2", suggestedQuantity: "2", status: "missing",
      existing: [{ listName: "Danh sách cũ", quantity: "100" }],
    });
    expect(result.optional).toEqual([{ id: "line-b", recipeName: "Món trứng", ingredientName: "Trứng" }]);
    expect(manager.findOne).toHaveBeenCalledWith(MealPlan, expect.objectContaining({
      where: { householdId: "household-a", startDate: input.weekStart },
    }));
    expect(query.innerJoin).toHaveBeenCalledWith(expect.anything(), expect.anything(), expect.anything(),
      expect.objectContaining({ householdId: "household-a" }));
    const withOptional = await previewMealPlanRequirements("user-a", { ...input, optionalIngredientIds: ["line-b"] });
    expect(withOptional.lines[0]).toMatchObject({ required: "8", available: "4", missing: "4" });
  });

  it("does not claim a shortage when stock cannot be converted, or accept another household's item", async () => {
    stockUnit = "unknown";
    const result = await previewMealPlanRequirements("user-a", input);
    expect(result.lines[0]).toMatchObject({ status: "unknown", missing: null, suggestedQuantity: null });
    includeBothItems = false;
    await expect(previewMealPlanRequirements("user-a", input)).rejects.toThrow("không còn thuộc thực đơn");
  });

  it("rechecks the reviewed result before writing and creates all items in the same transaction", async () => {
    const result = await previewMealPlanRequirements("user-a", input);
    const payload = {
      ...input, requestId: "request", revision: result.revision, name: "Đi chợ",
      shoppingDate: "2099-01-05", items: [{ ingredientId: "egg", quantity: 3 }],
    };
    stockQuantity = 2;
    await expect(createMealPlanShoppingList("user-a", payload)).rejects.toThrow("đã thay đổi");
    expect(manager.save).not.toHaveBeenCalled();
    stockQuantity = 1;
    expect(await createMealPlanShoppingList("user-a", payload)).toEqual({ id: "new-list" });
    expect(manager.save).toHaveBeenCalledWith(ShoppingList, expect.objectContaining({
      householdId: "household-a", tempId: "request", creatorId: "user-a",
    }));
    expect(manager.save).toHaveBeenCalledWith(ShoppingListItem, expect.objectContaining({
      shoppingListId: "new-list", ingredientId: "egg", unitId: "piece", quantity: 3, totalPrice: 0,
    }));
  });

  it("rejects forged items and returns the original list when a request is retried", async () => {
    const result = await previewMealPlanRequirements("user-a", input);
    const payload = {
      ...input, requestId: "request", revision: result.revision, name: "Đi chợ",
      shoppingDate: "2099-01-05", items: [{ ingredientId: "other", quantity: 1 }],
    };
    await expect(createMealPlanShoppingList("user-a", payload)).rejects.toThrow("không còn thuộc");
    expect(manager.save).not.toHaveBeenCalled();
    manager.findOne.mockImplementation(async (entity) => {
      if (entity === Household) return { id: "household-a" };
      if (entity === ShoppingList) return {
        id: "previous-list", name: "Đi chợ", description: "Tạo từ thực đơn", shoppingDate: "2099-01-05",
      };
      return null;
    });
    manager.find.mockImplementation(async (entity) => entity === ShoppingListItem
      ? [{ ingredientId: "other", quantity: 1 }] : []);
    expect(await createMealPlanShoppingList("user-a", payload)).toEqual({ id: "previous-list" });
    await expect(createMealPlanShoppingList("user-a", { ...payload, name: "Tên khác" }))
      .rejects.toThrow("Mã yêu cầu đã được sử dụng");
    expect(manager.save).not.toHaveBeenCalled();
  });

  it("validates duplicate selections and quantity precision", () => {
    const id = "00000000-0000-4000-8000-000000000001";
    const base = { weekStart: "2026-12-28", itemIds: [id], optionalIngredientIds: [] };
    expect(MealPlanRequirementsSchema.safeParse({ ...base, itemIds: [id, id] }).success).toBe(false);
    expect(MealPlanShoppingSchema.safeParse({
      ...base, requestId: id, revision: "a".repeat(64), name: "Đi chợ", shoppingDate: "2026-12-29",
      items: [{ ingredientId: id, quantity: 0.001 }],
    }).success).toBe(false);
  });
});
