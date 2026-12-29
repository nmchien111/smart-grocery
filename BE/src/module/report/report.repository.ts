import { injectable } from "inversify";
import { EntityManager, In } from "typeorm";
import { FridgeItem } from "@/database/models/FridgeItem";
import { Ingredient } from "@/database/models/Ingredient";
import { InventoryTransaction } from "@/database/models/InventoryTransaction";
import { MealPlanItem } from "@/database/models/MealPlanItem";
import { Unit } from "@/database/models/Unit";
import { FridgeItemStatusEnum, InventoryTransactionTypeEnum } from "@/shared/constants/enum";
import { RawInventoryMovement, RawQuantity, RawTransactionGroup, ReportDates } from "./report.interface";

type RawNumber = string | number;

@injectable()
export class ReportRepository {
  async fridge(manager: EntityManager, householdId: string, dates: ReportDates) {
    return manager.createQueryBuilder(FridgeItem, "item")
      .select("COUNT(*)", "totalBatches")
      .addSelect('SUM(CASE WHEN item."status" = :available THEN 1 ELSE 0 END)', "availableBatches")
      .addSelect('SUM(CASE WHEN item."status" = :expired THEN 1 ELSE 0 END)', "expiredStatusBatches")
      .addSelect('SUM(CASE WHEN item."status" NOT IN (:...activeStatuses) THEN 1 ELSE 0 END)', "otherStatusBatches")
      .addSelect('SUM(CASE WHEN item."status" = :available AND item."expiryDate" >= :today AND item."expiryDate" < :expiryExclusive THEN 1 ELSE 0 END)', "expiringSoonBatches")
      .addSelect('SUM(CASE WHEN item."expiryDate" < :today THEN 1 ELSE 0 END)', "overdueBatches")
      .addSelect('SUM(CASE WHEN item."expiryDate" IS NULL THEN 1 ELSE 0 END)', "withoutExpiryBatches")
      .where('item."householdId" = :householdId', { householdId })
      .andWhere('item."quantity" > 0')
      .setParameters({
        available: FridgeItemStatusEnum.AVAILABLE,
        expired: FridgeItemStatusEnum.EXPIRED,
        activeStatuses: [FridgeItemStatusEnum.AVAILABLE, FridgeItemStatusEnum.EXPIRED],
        today: `${dates.today} 00:00:00`,
        expiryExclusive: `${dates.expiryExclusive} 00:00:00`,
      })
      .getRawOne<Record<string, RawNumber | null>>();
  }

  private transactions(manager: EntityManager, householdId: string, dates: ReportDates) {
    return manager.createQueryBuilder(InventoryTransaction, "tx")
      .where('tx."householdId" = :householdId', { householdId })
      .andWhere('tx."createdAt" >= :fromDate AND tx."createdAt" < :toDate', {
        fromDate: `${dates.fromDate} 00:00:00`,
        toDate: `${dates.toExclusive} 00:00:00`,
      });
  }

  async inventoryMovements(manager: EntityManager, householdId: string, dates: ReportDates): Promise<RawInventoryMovement[]> {
    const date = `SUBSTR(CAST(tx."createdAt" AS text), 1, 10)`;
    return this.transactions(manager, householdId, dates)
      .select(date, "date")
      .addSelect('tx."transactionType"', "transactionType")
      .addSelect("COUNT(*)", "events")
      .groupBy(date)
      .addGroupBy('tx."transactionType"')
      .orderBy(date, "ASC")
      .getRawMany<RawInventoryMovement>();
  }

  async transactionGroups(manager: EntityManager, householdId: string, dates: ReportDates): Promise<RawTransactionGroup[]> {
    const date = `SUBSTR(CAST(tx."createdAt" AS text), 1, 10)`;
    return this.transactions(manager, householdId, dates)
      .leftJoin("tx.ingredient", "ingredient")
      .leftJoin("ingredient.category", "category")
      .select(date, "date")
      .addSelect("category.id", "categoryId")
      .addSelect("category.name", "categoryName")
      .addSelect('tx."transactionType"', "transactionType")
      .addSelect('tx."wasteReason"', "wasteReason")
      .addSelect("COUNT(*)", "events")
      .addSelect('SUM(ABS(tx."valueDelta"))', "recordedValue")
      .addSelect('SUM(CASE WHEN tx."valueDelta" IS NULL THEN 1 ELSE 0 END)', "missingValueEvents")
      .addSelect('SUM(CASE WHEN tx."valueDelta" = 0 THEN 1 ELSE 0 END)', "zeroValueEvents")
      .addSelect(`SUM(CASE WHEN (tx."transactionType" = :purchase AND tx."valueDelta" < 0)
        OR (tx."transactionType" IN (:...withdrawals) AND tx."valueDelta" > 0) THEN 1 ELSE 0 END)`, "invalidValueEvents")
      .andWhere('tx."transactionType" IN (:...types)', {
        types: [InventoryTransactionTypeEnum.PURCHASE_IN, InventoryTransactionTypeEnum.COOK_OUT, InventoryTransactionTypeEnum.WASTE],
      })
      .setParameters({
        purchase: InventoryTransactionTypeEnum.PURCHASE_IN,
        withdrawals: [InventoryTransactionTypeEnum.COOK_OUT, InventoryTransactionTypeEnum.WASTE],
      })
      .groupBy(date)
      .addGroupBy("category.id")
      .addGroupBy("category.name")
      .addGroupBy('tx."transactionType"')
      .addGroupBy('tx."wasteReason"')
      .orderBy(date, "ASC")
      .getRawMany<RawTransactionGroup>();
  }

  async quantities(
    manager: EntityManager, householdId: string, dates: ReportDates,
    types: InventoryTransactionTypeEnum[] = [InventoryTransactionTypeEnum.COOK_OUT, InventoryTransactionTypeEnum.WASTE],
  ): Promise<RawQuantity[]> {
    return this.transactions(manager, householdId, dates)
      .leftJoin("tx.ingredient", "ingredient")
      .leftJoin("tx.unit", "unit")
      .select('tx."transactionType"', "transactionType")
      .addSelect('tx."ingredientId"', "ingredientId")
      .addSelect('ingredient."name"', "ingredientName")
      .addSelect('tx."unitId"', "unitId")
      .addSelect('unit."name"', "unitName")
      .addSelect('SUM(ABS(tx."quantityDelta"))', "quantity")
      .addSelect('SUM(CASE WHEN tx."quantityDelta" >= 0 THEN 1 ELSE 0 END)', "invalidEvents")
      .andWhere('tx."transactionType" IN (:...types)', { types })
      .groupBy('tx."transactionType"')
      .addGroupBy('tx."ingredientId"')
      .addGroupBy('ingredient."name"')
      .addGroupBy('tx."unitId"')
      .addGroupBy('unit."name"')
      .orderBy('tx."ingredientId"', "ASC")
      .addOrderBy('tx."unitId"', "ASC")
      .getRawMany<RawQuantity>();
  }

  async quantityUnits(manager: EntityManager, ingredientIds: string[]) {
    if (!ingredientIds.length) return { ingredients: [], units: [] };
    const ingredients = await manager.find(Ingredient, {
      where: { id: In(ingredientIds) },
      select: { id: true, baseUnitId: true, baseUnit: { id: true, name: true } },
      relations: { baseUnit: true },
    });
    const units = await manager.find(Unit, {
      where: { ingredientId: In(ingredientIds) },
      select: { ingredientId: true, unitId: true, conversionRate: true },
    });
    return { ingredients, units };
  }

  async mealPlan(manager: EntityManager, householdId: string, dates: ReportDates) {
    return manager.createQueryBuilder(MealPlanItem, "item")
      .innerJoin("item.mealPlan", "plan")
      .select("COUNT(*)", "plannedItems")
      .addSelect(`COUNT(DISTINCT (item."date" || '|' || item."mealType"))`, "plannedMeals")
      .where('plan."householdId" = :householdId', { householdId })
      .andWhere('item."date" >= :fromDate AND item."date" <= :toDate', dates)
      .getRawOne<Record<string, RawNumber>>();
  }
}
