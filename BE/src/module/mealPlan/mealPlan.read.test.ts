import "reflect-metadata";
import { afterAll, beforeAll, describe, expect, it, jest } from "@jest/globals";
import { DataSource, EntitySchema } from "typeorm";
import DatabaseConfig from "@/config/database";
import { Household } from "@/database/models/Household";
import { MealPlan } from "@/database/models/MealPlan";
import { MealPlanItem } from "@/database/models/MealPlanItem";
import { Recipe } from "@/database/models/Recipe";
import { getShoppingHouseholdId } from "@/module/shoppingList/shoppingList.access";
import { HouseholdStatusEnum } from "@/shared/constants/enum";
import { MealPlanRepository } from "./mealPlan.repository";
import { MealPlanService } from "./mealPlan.service";

jest.mock("@/config/database", () => ({ __esModule: true, default: { manager: {} } }));
jest.mock("@/shared/base/BaseService", () => ({ BaseService: class {} }));
jest.mock("@/module/shoppingList/shoppingList.access", () => ({ getShoppingHouseholdId: jest.fn() }));

describe("weekly meal plan reads", () => {
  let source: DataSource;
  const service = new MealPlanService({} as MealPlanRepository);

  beforeAll(async () => {
    const household = new EntitySchema<Household>({
      name: "TestMealHousehold", target: Household,
      columns: {
        id: { type: "varchar", primary: true },
        name: { type: "varchar" },
        code: { type: "varchar", nullable: true },
        status: { type: "varchar" },
        deletedAt: { type: "datetime", nullable: true, deleteDate: true },
      },
    });
    const recipe = new EntitySchema<Recipe>({
      name: "TestMealRecipe", target: Recipe,
      columns: {
        id: { type: "varchar", primary: true },
        name: { type: "varchar" },
        instructions: { type: "text" },
        deletedAt: { type: "datetime", nullable: true, deleteDate: true },
      },
    });
    const plan = new EntitySchema<MealPlan>({
      name: "TestMealPlan", target: MealPlan,
      columns: {
        id: { type: "varchar", primary: true },
        name: { type: "varchar" },
        householdId: { type: "varchar" },
        startDate: { type: "date" },
        endDate: { type: "date" },
        note: { type: "text", nullable: true },
        createdAt: { type: "datetime" },
        updatedAt: { type: "datetime", nullable: true },
        deletedAt: { type: "datetime", nullable: true, deleteDate: true },
      },
      relations: {
        household: { type: "many-to-one", target: "Household", joinColumn: { name: "householdId" } },
        items: { type: "one-to-many", target: "MealPlanItem", inverseSide: "mealPlan" },
      },
    });
    const item = new EntitySchema<MealPlanItem>({
      name: "TestMealItem", target: MealPlanItem,
      columns: {
        id: { type: "varchar", primary: true },
        mealPlanId: { type: "varchar" },
        recipeId: { type: "varchar" },
        date: { type: "date" },
        mealType: { type: "varchar" },
        servings: { type: "int" },
        note: { type: "text", nullable: true },
        createdAt: { type: "datetime" },
        updatedAt: { type: "datetime", nullable: true },
        deletedAt: { type: "datetime", nullable: true, deleteDate: true },
      },
      relations: {
        mealPlan: { type: "many-to-one", target: "MealPlan", joinColumn: { name: "mealPlanId" } },
        recipe: { type: "many-to-one", target: "Recipe", joinColumn: { name: "recipeId" } },
      },
    });
    source = new DataSource({ type: "sqlite", database: ":memory:", synchronize: true, entities: [household, recipe, plan, item] });
    await source.initialize();
    Object.defineProperty(DatabaseConfig, "manager", { value: source.manager, configurable: true });
    await source.manager.insert(Household, [
      { id: "a", name: "A", status: HouseholdStatusEnum.ACTIVE },
      { id: "b", name: "B", status: HouseholdStatusEnum.ACTIVE },
    ]);
    await source.manager.insert(Recipe, { id: "recipe", name: "Canh", instructions: "Hướng dẫn" });
    const createdAt = new Date("2026-12-28T00:00:00Z");
    await source.manager.insert(MealPlan, [
      { id: "plan-a", householdId: "a", name: "A", startDate: "2026-12-28", endDate: "2027-01-03", createdAt },
      { id: "plan-b", householdId: "b", name: "B", startDate: "2026-12-28", endDate: "2027-01-03", createdAt },
    ]);
    await source.manager.insert(MealPlanItem, [
      { id: "item-a", mealPlanId: "plan-a", recipeId: "recipe", date: "2026-12-28", mealType: "lunch", servings: 2, createdAt },
      { id: "item-b", mealPlanId: "plan-b", recipeId: "recipe", date: "2026-12-28", mealType: "dinner", servings: 1, createdAt },
      { id: "deleted", mealPlanId: "plan-a", recipeId: "recipe", date: "2026-12-28", mealType: "lunch", servings: 1, createdAt, deletedAt: new Date() },
    ]);
    jest.mocked(getShoppingHouseholdId).mockImplementation(async (_manager, userId) => userId);
  });

  afterAll(async () => {
    if (source?.isInitialized) await source.destroy();
  });

  it("returns only the selected household's live items and required recipe fields", async () => {
    const plans = await service.listWeekForUser("a", "2026-12-28");
    expect(plans).toHaveLength(1);
    expect(plans[0]).toMatchObject({
      id: "plan-a", items: [{ id: "item-a", recipe: { id: "recipe", name: "Canh" } }],
    });
    expect(plans[0].items).toHaveLength(1);
    expect(plans[0].items?.[0].recipe).not.toHaveProperty("instructions");
    expect((await service.listWeekForUser("b", "2026-12-28"))[0].items?.[0].id).toBe("item-b");
    expect(await service.listWeekForUser("a", "2027-01-04")).toEqual([]);
  });
});
