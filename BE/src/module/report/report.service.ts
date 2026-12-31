import { inject, injectable } from "inversify";
import dayjs from "dayjs";
import utc from "dayjs/plugin/utc";
import timezone from "dayjs/plugin/timezone";
import Decimal from "decimal.js";
import DatabaseConfig from "@/config/database";
import { Ingredient } from "@/database/models/Ingredient";
import { Unit } from "@/database/models/Unit";
import { getShoppingHouseholdId } from "@/module/shoppingList/shoppingList.access";
import { InventoryTransactionTypeEnum, InventoryWasteReasonEnum } from "@/shared/constants/enum";
import { ConflictError } from "@/shared/types/errors";
import {
  RawQuantity, RawTransactionGroup, ReportCategoryEvents, ReportDates, ReportInventory, ReportOverview,
  ReportPeriod, ReportQuantity, ReportSpending, ReportValue,
} from "./report.interface";
import { ReportRepository } from "./report.repository";
import { REPORT_TYPES } from "./report.types";
import { ReportQuery } from "./report.validator";

dayjs.extend(utc);
dayjs.extend(timezone);

const TIMEZONE = "Asia/Ho_Chi_Minh" as const;
const EXPIRY_DAYS = 3;
const ReportDecimal = Decimal.clone({ precision: 60 });

function count(value: string | number | null): number {
  if (value === null) return 0;
  const parsed = Number(value);
  if (!Number.isSafeInteger(parsed) || parsed < 0) throw new ConflictError("Dữ liệu thống kê không hợp lệ");
  return parsed;
}

function amount(value: string | number | null): string {
  if (value === null) return "0.00";
  const parsed = new ReportDecimal(value);
  if (!parsed.isFinite() || parsed.isNegative()) throw new ConflictError("Giá trị thống kê không hợp lệ");
  return parsed.toFixed(2);
}

function emptyValue(): ReportValue {
  return { events: 0, recordedValue: "0.00", missingValueEvents: 0, zeroValueEvents: 0 };
}

function addCount(left: number, right: number): number {
  const result = left + right;
  if (!Number.isSafeInteger(result)) throw new ConflictError("Dữ liệu thống kê vượt phạm vi hỗ trợ");
  return result;
}

function addValue(target: ReportValue, row: RawTransactionGroup): void {
  if (count(row.invalidValueEvents)) throw new ConflictError("Dữ liệu giá trị giao dịch không hợp lệ");
  target.events = addCount(target.events, count(row.events));
  target.recordedValue = new ReportDecimal(target.recordedValue).plus(amount(row.recordedValue)).toFixed(2);
  target.missingValueEvents = addCount(target.missingValueEvents, count(row.missingValueEvents));
  target.zeroValueEvents = addCount(target.zeroValueEvents, count(row.zeroValueEvents));
}

function buildDates(query: ReportQuery): ReportDates {
  const today = dayjs().tz(TIMEZONE).format("YYYY-MM-DD");
  const fromDate = query.fromDate ?? dayjs.utc(today).subtract(29, "day").format("YYYY-MM-DD");
  const toDate = query.toDate ?? today;
  return {
    fromDate, toDate, today,
    toExclusive: dayjs.utc(toDate).add(1, "day").format("YYYY-MM-DD"),
    expiryExclusive: dayjs.utc(today).add(EXPIRY_DAYS + 1, "day").format("YYYY-MM-DD"),
  };
}

function period(dates: ReportDates): ReportPeriod {
  return { fromDate: dates.fromDate, toDate: dates.toDate, timezone: TIMEZONE };
}

function previousDates(dates: ReportDates): ReportDates | null {
  const days = dayjs.utc(dates.toExclusive).diff(dayjs.utc(dates.fromDate), "day");
  const previousStart = dayjs.utc(dates.fromDate).subtract(days, "day");
  if (previousStart.year() < 1) return null;
  return {
    ...dates,
    fromDate: previousStart.format("YYYY-MM-DD"),
    toDate: dayjs.utc(dates.fromDate).subtract(1, "day").format("YYYY-MM-DD"),
    toExclusive: dates.fromDate,
  };
}

function kind(type: InventoryTransactionTypeEnum): "purchase" | "consumption" | "waste" {
  if (type === InventoryTransactionTypeEnum.PURCHASE_IN) return "purchase";
  if (type === InventoryTransactionTypeEnum.COOK_OUT) return "consumption";
  if (type === InventoryTransactionTypeEnum.WASTE) return "waste";
  throw new ConflictError("Loại biến động thống kê không hợp lệ");
}

function isWasteReason(value: string | null): value is InventoryWasteReasonEnum {
  return Object.values(InventoryWasteReasonEnum).some((reason) => reason === value);
}

function movementField(type: InventoryTransactionTypeEnum): "purchaseEvents" | "consumptionEvents" | "wasteEvents" | "adjustmentEvents" {
  switch (type) {
    case InventoryTransactionTypeEnum.PURCHASE_IN: return "purchaseEvents";
    case InventoryTransactionTypeEnum.COOK_OUT: return "consumptionEvents";
    case InventoryTransactionTypeEnum.WASTE: return "wasteEvents";
    case InventoryTransactionTypeEnum.MANUAL_ADJUST: return "adjustmentEvents";
    default: throw new ConflictError("Loại biến động thống kê không hợp lệ");
  }
}

function emptyMovementCounts() {
  return { purchaseEvents: 0, consumptionEvents: 0, wasteEvents: 0, adjustmentEvents: 0 };
}

function reportQuantity(row: RawQuantity): ReportQuantity {
  if (count(row.invalidEvents)) throw new ConflictError("Dữ liệu xuất kho không hợp lệ");
  return {
    ingredientId: row.ingredientId, ingredientName: row.ingredientName,
    unitId: row.unitId, unitName: row.unitName, quantity: amount(row.quantity),
  };
}

function convertConsumption(
  rows: RawQuantity[], ingredients: Ingredient[], units: Unit[],
): Pick<ReportInventory, "consumptionQuantities" | "unconvertedConsumptionQuantities"> {
  const ingredientById = new Map(ingredients.map((ingredient) => [ingredient.id, ingredient]));
  const rates = new Map<string, Decimal>();
  for (const unit of units) {
    if (!unit.ingredientId || !unit.unitId) continue;
    const key = JSON.stringify([unit.ingredientId, unit.unitId]);
    if (rates.has(key)) throw new ConflictError("Quy đổi đơn vị bị trùng; cần đối soát");
    const rate = new ReportDecimal(unit.conversionRate);
    if (rate.isFinite() && rate.gt(0)) rates.set(key, rate);
  }
  const totals = new Map<string, ReportQuantity>();
  const unconvertedConsumptionQuantities: ReportQuantity[] = [];
  for (const row of rows) {
    const original = reportQuantity(row);
    const ingredient = ingredientById.get(row.ingredientId);
    const rate = ingredient?.baseUnitId === row.unitId
      ? new ReportDecimal(1)
      : rates.get(JSON.stringify([row.ingredientId, row.unitId]));
    if (!ingredient?.baseUnitId || !rate) {
      unconvertedConsumptionQuantities.push(original);
      continue;
    }
    const quantity = new ReportDecimal(original.quantity).mul(rate);
    const total = totals.get(row.ingredientId);
    if (total) {
      total.quantity = new ReportDecimal(total.quantity).plus(quantity).toFixed();
    } else {
      totals.set(row.ingredientId, {
        ingredientId: row.ingredientId, ingredientName: row.ingredientName,
        unitId: ingredient.baseUnitId, unitName: ingredient.baseUnit?.name ?? null,
        quantity: quantity.toFixed(),
      });
    }
  }
  return { consumptionQuantities: [...totals.values()], unconvertedConsumptionQuantities };
}

@injectable()
export class ReportService {
  constructor(@inject(REPORT_TYPES.ReportRepository) private readonly repository: ReportRepository) {}

  async getInventory(userId: string, query: ReportQuery = {}): Promise<ReportInventory> {
    const dates = buildDates(query);
    return DatabaseConfig.transaction("REPEATABLE READ", async (manager) => {
      const householdId = await getShoppingHouseholdId(manager, userId);
      const fridge = await this.repository.fridge(manager, householdId, dates);
      if (!fridge) throw new ConflictError("Không thể tổng hợp dữ liệu tủ lạnh");
      const rows = await this.repository.inventoryMovements(manager, householdId, dates);
      const quantities = await this.repository.quantities(
        manager, householdId, dates, [InventoryTransactionTypeEnum.COOK_OUT],
      );
      const { ingredients, units } = await this.repository.quantityUnits(
        manager, [...new Set(quantities.map((row) => row.ingredientId))],
      );
      const movements: ReportInventory["movements"] = { ...emptyMovementCounts(), daily: [] };
      const days = new Map<string, ReportInventory["movements"]["daily"][number]>();
      for (const row of rows) {
        const field = movementField(row.transactionType);
        const events = count(row.events);
        let day = days.get(row.date);
        if (!day) {
          day = { date: row.date, ...emptyMovementCounts() };
          days.set(row.date, day);
        }
        movements[field] = addCount(movements[field], events);
        day[field] = addCount(day[field], events);
      }
      movements.daily = [...days.values()];
      return {
        period: period(dates),
        ...convertConsumption(quantities, ingredients, units),
        movements,
        fridge: {
          totalBatches: count(fridge.totalBatches), availableBatches: count(fridge.availableBatches),
          expiredStatusBatches: count(fridge.expiredStatusBatches), otherStatusBatches: count(fridge.otherStatusBatches),
          expiringSoonBatches: count(fridge.expiringSoonBatches), overdueBatches: count(fridge.overdueBatches),
          withoutExpiryBatches: count(fridge.withoutExpiryBatches), expiryDays: EXPIRY_DAYS,
          asOfDate: dates.today, timezone: TIMEZONE,
        },
      };
    });
  }

  async getOverview(userId: string, query: ReportQuery): Promise<ReportOverview> {
    const dates = buildDates(query);
    return DatabaseConfig.transaction("REPEATABLE READ", async (manager) => {
      const householdId = await getShoppingHouseholdId(manager, userId);
      const rows = await this.repository.transactionGroups(manager, householdId, dates);
      const quantities = await this.repository.quantities(manager, householdId, dates);
      const consumptionRows = quantities.filter((row) => row.transactionType === InventoryTransactionTypeEnum.COOK_OUT);
      const { ingredients, units } = await this.repository.quantityUnits(
        manager, [...new Set(consumptionRows.map((row) => row.ingredientId))],
      );
      const converted = convertConsumption(consumptionRows, ingredients, units);
      const plans = await this.repository.mealPlan(manager, householdId, dates);
      if (!plans) throw new ConflictError("Không thể tổng hợp dữ liệu thực đơn");
      const result: ReportOverview = {
        period: period(dates), purchase: emptyValue(), consumption: {
          events: 0, quantities: [],
          convertedQuantities: converted.consumptionQuantities,
          unconvertedQuantities: converted.unconvertedConsumptionQuantities,
        },
        waste: { events: 0, quantities: [], reasons: [] }, daily: [], categories: [],
        mealPlan: { plannedItems: count(plans.plannedItems), plannedMeals: count(plans.plannedMeals) },
      };
      const days = new Map<string, ReportOverview["daily"][number]>();
      const categories = new Map<string | null, ReportCategoryEvents>();
      const reasons = new Map<InventoryWasteReasonEnum, number>();
      for (const row of rows) {
        const type = kind(row.transactionType);
        const value = emptyValue();
        addValue(value, row);
        let day = days.get(row.date);
        if (!day) {
          day = { date: row.date, purchaseEvents: 0, consumptionEvents: 0, wasteEvents: 0 };
          days.set(row.date, day);
        }
        let category = categories.get(row.categoryId);
        if (!category) {
          category = { categoryId: row.categoryId, categoryName: row.categoryName, purchaseEvents: 0, consumptionEvents: 0, wasteEvents: 0 };
          categories.set(row.categoryId, category);
        }
        const fields = { purchase: "purchaseEvents", consumption: "consumptionEvents", waste: "wasteEvents" } as const;
        const field = fields[type];
        day[field] = addCount(day[field], value.events);
        category[field] = addCount(category[field], value.events);
        if (type === "purchase") addValue(result.purchase, row);
        if (type === "consumption") result.consumption.events = addCount(result.consumption.events, value.events);
        if (type === "waste") {
          if (!isWasteReason(row.wasteReason)) throw new ConflictError("Dữ liệu lý do lãng phí không hợp lệ");
          result.waste.events = addCount(result.waste.events, value.events);
          reasons.set(row.wasteReason, addCount(reasons.get(row.wasteReason) ?? 0, value.events));
        }
      }
      for (const row of quantities) {
        const type = kind(row.transactionType);
        if (type === "purchase") throw new ConflictError("Loại biến động thống kê không hợp lệ");
        result[type].quantities.push(reportQuantity(row));
      }
      result.daily = [...days.values()];
      result.categories = [...categories.values()];
      result.waste.reasons = [...reasons].map(([reason, events]) => ({ reason, events }));
      return result;
    });
  }

  async getSpending(userId: string, query: ReportQuery): Promise<ReportSpending> {
    const dates = buildDates(query);
    const previous = previousDates(dates);
    return DatabaseConfig.transaction("REPEATABLE READ", async (manager) => {
      const householdId = await getShoppingHouseholdId(manager, userId);
      const rows = await this.repository.transactionGroups(manager, householdId, dates);
      const previousRows = previous ? await this.repository.transactionGroups(manager, householdId, previous) : [];
      const result: ReportSpending = {
        period: period(dates), previousPeriod: previous ? period(previous) : null,
        purchase: emptyValue(), consumption: emptyValue(), waste: emptyValue(),
        purchaseGrowthPercent: null, categories: [],
      };
      const categories = new Map<string | null, ReportSpending["categories"][number]>();
      for (const row of rows) {
        const type = kind(row.transactionType);
        if (type === "waste" && !isWasteReason(row.wasteReason)) {
          throw new ConflictError("Dữ liệu lý do lãng phí không hợp lệ");
        }
        addValue(result[type], row);
        let category = categories.get(row.categoryId);
        if (!category) {
          category = { categoryId: row.categoryId, categoryName: row.categoryName, purchase: emptyValue(), consumption: emptyValue(), waste: emptyValue() };
          categories.set(row.categoryId, category);
        }
        addValue(category[type], row);
      }
      const previousPurchase = emptyValue();
      for (const row of previousRows) if (kind(row.transactionType) === "purchase") addValue(previousPurchase, row);
      if (previous && !result.purchase.missingValueEvents && !result.purchase.zeroValueEvents &&
          !previousPurchase.missingValueEvents && !previousPurchase.zeroValueEvents &&
          !new ReportDecimal(previousPurchase.recordedValue).isZero()) {
        result.purchaseGrowthPercent = new ReportDecimal(result.purchase.recordedValue)
          .minus(previousPurchase.recordedValue).div(previousPurchase.recordedValue).times(100).toFixed(2);
      }
      result.categories = [...categories.values()];
      return result;
    });
  }
}
