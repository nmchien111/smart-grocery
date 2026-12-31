import "reflect-metadata";
import { afterAll, beforeAll, describe, expect, it, jest } from "@jest/globals";
import { DataSource, EntitySchema, ObjectLiteral, SelectQueryBuilder } from "typeorm";
import { Household } from "@/database/models/Household";
import { MealPlan } from "@/database/models/MealPlan";
import { MealPlanItem } from "@/database/models/MealPlanItem";
import { Recipe } from "@/database/models/Recipe";
import { getShoppingHouseholdId } from "@/module/shoppingList/shoppingList.access";
import { withTransaction } from "@/shared/base/TransactionManager";
import { HouseholdStatusEnum, MealSlotEnum } from "@/shared/constants/enum";
import { MealPlanRepository } from "./mealPlan.repository";
import { MealPlanService } from "./mealPlan.service";

jest.mock("@/config/database", () => ({ __esModule: true, default: {} }));
jest.mock("@/shared/base/BaseService", () => ({ BaseService: class {} }));
jest.mock("@/shared/base/TransactionManager", () => ({ withTransaction: jest.fn() }));
jest.mock("@/module/shoppingList/shoppingList.access", () => ({ getShoppingHouseholdId: jest.fn() }));

describe("batch meal plan transaction", () => {
  let source: DataSource;
  const service = new MealPlanService({} as MealPlanRepository);
  const slot = { date: "2026-12-28", mealType: MealSlotEnum.LUNCH, servings: 1 };

  beforeAll(async () => {
    const household = new EntitySchema<Household>({
      name: "BatchHousehold", target: Household,
      columns: { id: { type: "varchar", primary: true }, isActive: { type: "boolean" }, status: { type: "varchar" } },
    });
    const recipe = new EntitySchema<Recipe>({
      name: "BatchRecipe", target: Recipe, columns: { id: { type: "varchar", primary: true } },
    });
    const plan = new EntitySchema<MealPlan>({
      name: "BatchPlan", target: MealPlan,
      columns: {
        id: { type: "varchar", primary: true }, householdId: { type: "varchar" },
        startDate: { type: "varchar" }, endDate: { type: "varchar" },
      },
    });
    const item = new EntitySchema<MealPlanItem>({
      name: "BatchItem", target: MealPlanItem,
      columns: {
        id: { type: "varchar", primary: true, generated: "uuid" },
        mealPlanId: { type: "varchar" }, recipeId: { type: "varchar" }, date: { type: "varchar" },
        mealType: { type: "varchar" }, servings: { type: "integer" },
        note: { type: "varchar", nullable: true }, creatorId: { type: "varchar", nullable: true },
      },
    });
    source = new DataSource({ type: "sqlite", database: ":memory:", synchronize: true, entities: [household, recipe, plan, item] });
    await source.initialize();
    await source.getRepository(Household).insert({ id: "h", isActive: true, status: HouseholdStatusEnum.ACTIVE });
    await source.getRepository(Recipe).insert([{ id: "r1" }, { id: "r2" }]);
    await source.getRepository(MealPlan).insert({ id: "p", householdId: "h", startDate: "2026-12-28", endDate: "2027-01-03" });
    await source.getRepository(MealPlanItem).insert({ ...slot, mealPlanId: "p", recipeId: "r2" });
    jest.mocked(getShoppingHouseholdId).mockResolvedValue("h");
    jest.mocked(withTransaction).mockImplementation((callback) => source.transaction(callback));
  });

  afterAll(async () => {
    if (source?.isInitialized) await source.destroy();
  });

  it("rolls back earlier inserts when a later item is already present", async () => {
    const lock = jest.spyOn(SelectQueryBuilder.prototype, "setLock")
      .mockImplementation(function (this: SelectQueryBuilder<ObjectLiteral>) { return this; });
    try {
      await expect(service.addItemsForUser("user", "2026-12-28", [
        { ...slot, recipeId: "r1" },
        { ...slot, recipeId: "r2" },
      ], async () => undefined)).rejects.toThrow("đã có");
      const items = await source.getRepository(MealPlanItem).find();
      expect(items.map((item) => item.recipeId)).toEqual(["r2"]);
    } finally {
      lock.mockRestore();
    }
  });
});
