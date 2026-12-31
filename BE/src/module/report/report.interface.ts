import { InventoryTransactionTypeEnum, InventoryWasteReasonEnum } from "@/shared/constants/enum";

export interface ReportDates {
  fromDate: string;
  toDate: string;
  toExclusive: string;
  today: string;
  expiryExclusive: string;
}

type RawNumber = string | number;

export interface RawTransactionGroup {
  date: string;
  categoryId: string | null;
  categoryName: string | null;
  transactionType: InventoryTransactionTypeEnum;
  wasteReason: string | null;
  events: RawNumber;
  recordedValue: RawNumber | null;
  missingValueEvents: RawNumber;
  zeroValueEvents: RawNumber;
  invalidValueEvents: RawNumber;
}

export interface RawQuantity {
  transactionType: InventoryTransactionTypeEnum;
  ingredientId: string;
  ingredientName: string | null;
  unitId: string;
  unitName: string | null;
  quantity: RawNumber;
  invalidEvents: RawNumber;
}

export interface RawInventoryMovement {
  date: string;
  transactionType: InventoryTransactionTypeEnum;
  events: RawNumber;
}

export interface ReportPeriod {
  fromDate: string;
  toDate: string;
  timezone: "Asia/Ho_Chi_Minh";
}

export interface ReportQuantity {
  ingredientId: string;
  ingredientName: string | null;
  unitId: string;
  unitName: string | null;
  quantity: string;
}

export interface ReportValue {
  events: number;
  recordedValue: string;
  missingValueEvents: number;
  zeroValueEvents: number;
}

export interface ReportCategoryEvents {
  categoryId: string | null;
  categoryName: string | null;
  purchaseEvents: number;
  consumptionEvents: number;
  wasteEvents: number;
}

export interface ReportOverview {
  period: ReportPeriod;
  purchase: ReportValue;
  consumption: {
    events: number;
    quantities: ReportQuantity[];
    convertedQuantities: ReportQuantity[];
    unconvertedQuantities: ReportQuantity[];
  };
  waste: { events: number; quantities: ReportQuantity[]; reasons: { reason: InventoryWasteReasonEnum; events: number }[] };
  daily: { date: string; purchaseEvents: number; consumptionEvents: number; wasteEvents: number }[];
  categories: ReportCategoryEvents[];
  mealPlan: { plannedItems: number; plannedMeals: number };
}

export interface ReportInventory {
  period: ReportPeriod;
  consumptionQuantities: ReportQuantity[];
  unconvertedConsumptionQuantities: ReportQuantity[];
  movements: {
    purchaseEvents: number;
    consumptionEvents: number;
    wasteEvents: number;
    adjustmentEvents: number;
    daily: {
      date: string;
      purchaseEvents: number;
      consumptionEvents: number;
      wasteEvents: number;
      adjustmentEvents: number;
    }[];
  };
  fridge: {
    totalBatches: number;
    availableBatches: number;
    expiredStatusBatches: number;
    otherStatusBatches: number;
    expiringSoonBatches: number;
    overdueBatches: number;
    withoutExpiryBatches: number;
    expiryDays: number;
    asOfDate: string;
    timezone: "Asia/Ho_Chi_Minh";
  };
}

export interface ReportSpending {
  period: ReportPeriod;
  previousPeriod: ReportPeriod | null;
  purchase: ReportValue;
  consumption: ReportValue;
  waste: ReportValue;
  purchaseGrowthPercent: string | null;
  categories: {
    categoryId: string | null;
    categoryName: string | null;
    purchase: ReportValue;
    consumption: ReportValue;
    waste: ReportValue;
  }[];
}
