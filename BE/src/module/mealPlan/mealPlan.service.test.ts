import "reflect-metadata";
import { beforeEach, describe, expect, it, jest } from "@jest/globals";
import { EntityManager } from "typeorm";
import DatabaseConfig from "@/config/database";
import { Household } from "@/database/models/Household";
import { MealPlan } from "@/database/models/MealPlan";
import { MealPlanItem } from "@/database/models/MealPlanItem";
import { Recipe } from "@/database/models/Recipe";
import { getShoppingHouseholdId } from "@/module/shoppingList/shoppingList.access";
import { withTransaction } from "@/shared/base/TransactionManager";
import { MealSlotEnum } from "@/shared/constants/enum";
import { ForbiddenError } from "@/shared/types/errors";
import { MealPlanRepository } from "./mealPlan.repository";
import { MealPlanService } from "./mealPlan.service";
import { AddWeeklyMealItemSchema, WeeklyMealPlanQuerySchema } from "./mealPlan.validator";

jest.mock("@/config/database", () => ({ __esModule: true, default: { manager: {} } }));
jest.mock("@/shared/base/BaseService", () => ({ BaseService: class {} }));
jest.mock("@/shared/base/TransactionManager", () => ({ withTransaction: jest.fn() }));
jest.mock("@/module/shoppingList/shoppingList.access", () => ({ getShoppingHouseholdId: jest.fn() }));

describe("meal plan household operations", () => {
  const service = new MealPlanService({} as MealPlanRepository);
  const weekStart = "2026-12-28";
  const recipeId = "00000000-0000-4000-8000-000000000001";
  const input = {
    weekStart,
    date: "2027-01-03",
    recipeId,
    mealType: MealSlotEnum.DINNER,
    servings: 2,
  };
  const plan = { id: "plan-a", householdId: "household-a", startDate: weekStart, endDate: "2027-01-03" };
  const item = { id: "item-a", mealPlanId: plan.id, date: input.date };
  const manager = {
    findOne: jest.fn<(entity: unknown, options: { where: Record<string, unknown> }) => Promise<object | null>>(),
    findOneOrFail: jest.fn<() => Promise<object>>().mockResolvedValue({ ...item, recipe: { id: recipeId, name: "Món" } }),
    create: jest.fn((_entity: unknown, data: object) => data),
    save: jest.fn(async (entity: unknown, data: object) =>
      entity === MealPlan ? { ...data, id: "plan-a" } : { ...data, id: "item-a" }),
    update: jest.fn(async (_entity: unknown, _id: string, _data: object) => undefined),
    softDelete: jest.fn(async (_entity: unknown, _id: string) => undefined),
  };

  beforeEach(() => {
    jest.clearAllMocks();
    Object.assign(DatabaseConfig.manager, manager);
    jest.mocked(getShoppingHouseholdId).mockResolvedValue("household-a");
    jest.mocked(withTransaction).mockImplementation(async (callback) =>
      callback(manager as unknown as EntityManager));
    manager.findOne.mockImplementation(async (entity, options) => {
      if (entity === Household) return { id: "household-a" };
      if (entity === Recipe) return { id: recipeId };
      if (entity === MealPlanItem) return item;
      if (entity === MealPlan && options.where.householdId === plan.householdId) return plan;
      return null;
    });
  });

  it("validates real dates, Mondays and supported meal slots", () => {
    expect(WeeklyMealPlanQuerySchema.safeParse({ weekStart: "2026-02-30" }).success).toBe(false);
    expect(WeeklyMealPlanQuerySchema.safeParse({ weekStart: "2026-12-29" }).success).toBe(false);
    expect(WeeklyMealPlanQuerySchema.safeParse({ weekStart }).success).toBe(true);
    expect(AddWeeklyMealItemSchema.safeParse({ ...input, mealType: "unknown" }).success).toBe(false);
    expect(AddWeeklyMealItemSchema.safeParse({ ...input, servings: 0 }).success).toBe(false);
  });

  it("reads only the current household's selected week", async () => {
    await service.listWeekForUser("user-a", weekStart);
    expect(getShoppingHouseholdId).toHaveBeenCalledWith(DatabaseConfig.manager, "user-a");
    expect(manager.findOne).toHaveBeenCalledWith(MealPlan, expect.objectContaining({
      where: { householdId: "household-a", startDate: weekStart },
    }));
  });

  it("creates the first weekly plan and its item under a locked household", async () => {
    manager.findOne.mockImplementation(async (entity) => {
      if (entity === Household) return { id: "household-a" };
      if (entity === Recipe) return { id: recipeId };
      return null;
    });
    await service.addItemForUser("user-a", input);
    expect(getShoppingHouseholdId).toHaveBeenCalledWith(expect.objectContaining({ findOne: manager.findOne }), "user-a", true);
    expect(manager.findOne).toHaveBeenCalledWith(Household, expect.objectContaining({
      lock: { mode: "pessimistic_write" },
    }));
    expect(manager.save).toHaveBeenCalledWith(MealPlan, expect.objectContaining({
      householdId: "household-a", startDate: weekStart, endDate: "2027-01-03", creatorId: "user-a",
    }));
    expect(manager.save).toHaveBeenCalledWith(MealPlanItem, expect.objectContaining({
      mealPlanId: "plan-a", recipeId, date: "2027-01-03", creatorId: "user-a",
    }));
  });

  it("reuses an existing week and rejects out-of-week dates and missing recipes", async () => {
    await service.addItemForUser("user-a", input);
    expect(manager.save.mock.calls.filter(([entity]) => entity === MealPlan)).toHaveLength(0);
    await expect(service.addItemForUser("user-a", { ...input, date: "2027-01-04" })).rejects.toThrow("thuộc tuần");
    manager.findOne.mockImplementation(async (entity) => entity === Household ? { id: "household-a" } : null);
    await expect(service.addItemForUser("user-a", input)).rejects.toThrow("công thức");
  });

  it("checks all recipes and consent before writing a batch and rejects repeated confirmation", async () => {
    const validate = jest.fn<(manager: EntityManager, householdId: string) => Promise<void>>().mockResolvedValue();
    manager.findOne.mockImplementation(async (entity) => {
      if (entity === Household) return { id: "household-a" };
      if (entity === Recipe) return { id: recipeId };
      if (entity === MealPlan) return plan;
      if (entity === MealPlanItem) return { id: "existing" };
      return null;
    });
    await expect(service.addItemsForUser("user-a", weekStart, [input], validate)).rejects.toThrow("đã có");
    expect(validate).toHaveBeenCalledWith(expect.objectContaining({ findOne: manager.findOne }), "household-a");
    expect(manager.save).not.toHaveBeenCalled();

    validate.mockRejectedValueOnce(new ForbiddenError("Đã thu hồi"));
    await expect(service.addItemsForUser("user-a", weekStart, [input], validate)).rejects.toThrow("thu hồi");
    expect(manager.save).not.toHaveBeenCalled();
  });

  it("prevents changes to another household's item or moves outside its week", async () => {
    jest.mocked(getShoppingHouseholdId).mockResolvedValue("household-b");
    await expect(service.updateItemForUser("user-b", item.id, { servings: 3 })).rejects.toThrow("Không tìm thấy");
    await expect(service.deleteItemForUser("user-b", item.id)).rejects.toThrow("Không tìm thấy");
    expect(manager.update).not.toHaveBeenCalled();
    expect(manager.softDelete).not.toHaveBeenCalled();
    jest.mocked(getShoppingHouseholdId).mockResolvedValue("household-a");
    await expect(service.updateItemForUser("user-a", item.id, { date: "2027-01-04" })).rejects.toThrow("thuộc tuần");
  });

  it("rejects users without membership and permits scoped updates and deletion", async () => {
    jest.mocked(getShoppingHouseholdId).mockRejectedValueOnce(new ForbiddenError("Không thuộc gia đình"));
    await expect(service.listWeekForUser("user-a", weekStart)).rejects.toThrow("Không thuộc gia đình");
    await service.updateItemForUser("user-a", item.id, { servings: 3 });
    expect(manager.update).toHaveBeenCalledWith(MealPlanItem, item.id, expect.objectContaining({
      servings: 3, updaterId: "user-a",
    }));
    await service.deleteItemForUser("user-a", item.id);
    expect(manager.softDelete).toHaveBeenCalledWith(MealPlanItem, item.id);
  });
});
