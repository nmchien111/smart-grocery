import { inject, injectable } from "inversify";
import { EntityManager } from "typeorm";
import DatabaseConfig from "@/config/database";
import { Household } from "@/database/models/Household";
import { MealPlan } from "@/database/models/MealPlan";
import { MealPlanItem } from "@/database/models/MealPlanItem";
import { Recipe } from "@/database/models/Recipe";
import { getShoppingHouseholdId } from "@/module/shoppingList/shoppingList.access";
import { BaseService } from "@/shared/base/BaseService";
import { withTransaction } from "@/shared/base/TransactionManager";
import { HouseholdStatusEnum } from "@/shared/constants/enum";
import { ConflictError, ForbiddenError, NotFoundError } from "@/shared/types/errors";
import { MealPlanRepository } from "./mealPlan.repository";
import { MealPlanRelations, MealPlanSelectFull } from "./mealPlan.select";
import { MEAL_PLAN_TYPES } from "./mealPlan.types";
import { AddWeeklyMealItemDto, EditWeeklyMealItemDto } from "./mealPlan.validator";
import { assertInWeek, weekEnd } from "./mealPlan.week";

const itemSelect = {
  id: true,
  mealPlanId: true,
  recipeId: true,
  date: true,
  mealType: true,
  servings: true,
  note: true,
  createdAt: true,
  updatedAt: true,
  recipe: { id: true, name: true },
} as const;

type WeeklyItemInput = Pick<AddWeeklyMealItemDto, "recipeId" | "date" | "mealType" | "servings" | "note">;

@injectable()
export class MealPlanService extends BaseService<MealPlan> {
  protected repository: MealPlanRepository;

  constructor(
    @inject(MEAL_PLAN_TYPES.MealPlanRepository) repository: MealPlanRepository,
  ) {
    super();
    this.repository = repository;
  }

  async listWeekForUser(userId: string, weekStart: string): Promise<MealPlan[]> {
    const manager = DatabaseConfig.manager;
    const householdId = await getShoppingHouseholdId(manager, userId);
    const plan = await manager.findOne(MealPlan, {
      where: { householdId, startDate: weekStart },
      select: MealPlanSelectFull,
      relations: MealPlanRelations,
    });
    return plan ? [plan] : [];
  }

  private async lockHousehold(manager: EntityManager, userId: string): Promise<string> {
    const householdId = await getShoppingHouseholdId(manager, userId, true);
    const household = await manager.findOne(Household, {
      where: { id: householdId, isActive: true, status: HouseholdStatusEnum.ACTIVE },
      select: { id: true },
      lock: { mode: "pessimistic_write" },
    });
    if (!household) throw new ForbiddenError("Hộ gia đình không hoạt động");
    return householdId;
  }

  private async requireRecipe(manager: EntityManager, recipeId: string): Promise<void> {
    const recipe = await manager.findOne(Recipe, {
      where: { id: recipeId },
      select: { id: true },
      lock: { mode: "pessimistic_read" },
    });
    if (!recipe) throw new NotFoundError("Không tìm thấy công thức");
  }

  private async getItemForHousehold(manager: EntityManager, itemId: string, householdId: string) {
    const candidate = await manager.findOne(MealPlanItem, {
      where: { id: itemId },
      select: { id: true, mealPlanId: true },
    });
    if (!candidate) throw new NotFoundError("Không tìm thấy món trong thực đơn");
    const plan = await manager.findOne(MealPlan, {
      where: { id: candidate.mealPlanId, householdId },
    });
    if (!plan) throw new NotFoundError("Không tìm thấy món trong thực đơn");
    const item = await manager.findOne(MealPlanItem, {
      where: { id: itemId, mealPlanId: plan.id },
      lock: { mode: "pessimistic_write" },
    });
    if (!item) throw new NotFoundError("Không tìm thấy món trong thực đơn");
    return { item, plan };
  }

  private async readItem(manager: EntityManager, id: string): Promise<MealPlanItem> {
    return manager.findOneOrFail(MealPlanItem, {
      where: { id },
      select: itemSelect,
      relations: { recipe: true },
    });
  }

  private async getOrCreateWeek(
    manager: EntityManager,
    householdId: string,
    userId: string,
    weekStart: string,
  ): Promise<MealPlan> {
    const existing = await manager.findOne(MealPlan, { where: { householdId, startDate: weekStart } });
    if (existing) return existing;
    return manager.save(MealPlan, manager.create(MealPlan, {
      householdId,
      name: `Thực đơn ${weekStart}`,
      startDate: weekStart,
      endDate: weekEnd(weekStart),
      creatorId: userId,
    }));
  }

  private async saveItem(manager: EntityManager, plan: MealPlan, userId: string, data: WeeklyItemInput): Promise<MealPlanItem> {
    assertInWeek(data.date, plan.startDate, plan.endDate);
    return manager.save(MealPlanItem, manager.create(MealPlanItem, {
      mealPlanId: plan.id,
      recipeId: data.recipeId,
      date: data.date,
      mealType: data.mealType,
      servings: data.servings,
      note: data.note ?? null,
      creatorId: userId,
    }));
  }

  async addItemForUser(userId: string, data: AddWeeklyMealItemDto): Promise<MealPlanItem> {
    const endDate = weekEnd(data.weekStart);
    assertInWeek(data.date, data.weekStart, endDate);
    return withTransaction(async (manager) => {
      const householdId = await this.lockHousehold(manager, userId);
      await this.requireRecipe(manager, data.recipeId);
      const plan = await this.getOrCreateWeek(manager, householdId, userId, data.weekStart);
      const item = await this.saveItem(manager, plan, userId, data);
      return this.readItem(manager, item.id);
    });
  }

  async addItemsForUser(
    userId: string,
    weekStart: string,
    items: WeeklyItemInput[],
    validate: (manager: EntityManager, householdId: string) => Promise<void>,
  ): Promise<MealPlan> {
    for (const item of items) assertInWeek(item.date, weekStart, weekEnd(weekStart));
    return withTransaction(async (manager) => {
      const householdId = await this.lockHousehold(manager, userId);
      for (const recipeId of [...new Set(items.map((item) => item.recipeId))].sort()) {
        await this.requireRecipe(manager, recipeId);
      }
      await validate(manager, householdId);
      const plan = await this.getOrCreateWeek(manager, householdId, userId, weekStart);
      for (const item of items) {
        const duplicate = await manager.findOne(MealPlanItem, {
          where: { mealPlanId: plan.id, date: item.date, mealType: item.mealType, recipeId: item.recipeId },
          select: { id: true },
        });
        if (duplicate) throw new ConflictError("Món đã có trong bữa ăn; vui lòng tải lại thực đơn");
        await this.saveItem(manager, plan, userId, item);
      }
      return manager.findOneOrFail(MealPlan, {
        where: { id: plan.id, householdId },
        select: MealPlanSelectFull,
        relations: MealPlanRelations,
      });
    });
  }

  async updateItemForUser(userId: string, itemId: string, data: EditWeeklyMealItemDto): Promise<MealPlanItem> {
    return withTransaction(async (manager) => {
      const householdId = await this.lockHousehold(manager, userId);
      const { item, plan } = await this.getItemForHousehold(manager, itemId, householdId);
      assertInWeek(data.date ?? item.date, plan.startDate, plan.endDate);
      if (data.recipeId) await this.requireRecipe(manager, data.recipeId);
      await manager.update(MealPlanItem, item.id, {
        recipeId: data.recipeId,
        date: data.date,
        mealType: data.mealType,
        servings: data.servings,
        note: data.note,
        updaterId: userId,
      });
      return this.readItem(manager, item.id);
    });
  }

  async deleteItemForUser(userId: string, itemId: string): Promise<void> {
    await withTransaction(async (manager) => {
      const householdId = await this.lockHousehold(manager, userId);
      const { item } = await this.getItemForHousehold(manager, itemId, householdId);
      await manager.softDelete(MealPlanItem, item.id);
    });
  }
}
