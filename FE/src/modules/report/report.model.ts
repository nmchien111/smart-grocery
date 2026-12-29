import { Entity } from "@/shared/base/entity";
import { ApiRequestQuery } from "@/shared/interfaces/api";
import { Attribute } from "../attribute";
import { z } from "zod";
import { InventoryWasteReasonEnum } from "@/shared/constants/enum";

export interface ReportQuery extends ApiRequestQuery {
  moreQuery?: any;
}

export interface ExtraUnit extends Entity {
  reportId: string;
  report: Report | null;

  unitId: string;
  unit: Attribute | null;

  conversionRate: number;

  defaultCostPerUnit: number;
}

export interface Report extends Entity {
  name: string;

  categoryId: string | null;

  defaultUnitId: string;

  defaultShelfLifeDays: number | null;
  storageTip: string | null;

  isVerified: boolean;

  category?: Attribute | null;

  // defaultUnit?: Unit;
}

const countSchema = z.number().int().nonnegative().safe();
const decimalSchema = z.string().regex(/^\d+(?:\.\d+)?$/);
const quantitySchema = z.object({
  ingredientId: z.string().min(1),
  ingredientName: z.string().nullable(),
  unitId: z.string().min(1),
  unitName: z.string().nullable(),
  quantity: decimalSchema,
});
const reasonSchema = z.object({
  reason: z.enum(InventoryWasteReasonEnum),
  events: countSchema,
});
const purchaseSchema = z.object({
  events: countSchema,
  recordedValue: decimalSchema,
  missingValueEvents: countSchema,
  zeroValueEvents: countSchema,
});

const periodSchema = z.object({ fromDate: z.iso.date(), toDate: z.iso.date(), timezone: z.literal("Asia/Ho_Chi_Minh") });
const categorySchema = z.object({
  categoryId: z.string().min(1).nullable(),
  categoryName: z.string().nullable(),
});

const movementCountsSchema = z.object({
  purchaseEvents: countSchema,
  consumptionEvents: countSchema,
  wasteEvents: countSchema,
  adjustmentEvents: countSchema,
});

export const reportInventorySchema = z.object({
  period: periodSchema,
  consumptionQuantities: z.array(quantitySchema),
  unconvertedConsumptionQuantities: z.array(quantitySchema),
  movements: movementCountsSchema.extend({
    daily: z.array(movementCountsSchema.extend({ date: z.iso.date() })),
  }),
  fridge: z.object({
    totalBatches: countSchema,
    availableBatches: countSchema,
    expiredStatusBatches: countSchema,
    otherStatusBatches: countSchema,
    expiringSoonBatches: countSchema,
    overdueBatches: countSchema,
    withoutExpiryBatches: countSchema,
    expiryDays: countSchema,
    asOfDate: z.iso.date(),
    timezone: z.literal("Asia/Ho_Chi_Minh"),
  }),
});

export const reportOverviewSchema = z.object({
  period: periodSchema,
  consumption: z.object({
    events: countSchema,
    quantities: z.array(quantitySchema),
    convertedQuantities: z.array(quantitySchema),
    unconvertedQuantities: z.array(quantitySchema),
  }),
  waste: z.object({ events: countSchema, quantities: z.array(quantitySchema), reasons: z.array(reasonSchema) }),
  purchase: purchaseSchema,
  categories: z.array(categorySchema.extend({
    purchaseEvents: countSchema,
    consumptionEvents: countSchema,
    wasteEvents: countSchema,
  })),
  daily: z.array(z.object({
    date: z.iso.date(),
    consumptionEvents: countSchema,
    wasteEvents: countSchema,
    purchaseEvents: countSchema,
  })),
  mealPlan: z.object({ plannedItems: countSchema, plannedMeals: countSchema }),
});

export const reportSpendingSchema = z.object({
  period: periodSchema,
  previousPeriod: periodSchema.nullable(),
  purchase: purchaseSchema,
  consumption: purchaseSchema,
  waste: purchaseSchema,
  purchaseGrowthPercent: z.string().regex(/^-?\d+(?:\.\d+)?$/).nullable(),
  categories: z.array(categorySchema.extend({
    purchase: purchaseSchema,
    consumption: purchaseSchema,
    waste: purchaseSchema,
  })),
});

export type ReportOverview = z.infer<typeof reportOverviewSchema>;
export type ReportInventory = z.infer<typeof reportInventorySchema>;
export type ReportSpending = z.infer<typeof reportSpendingSchema>;
export type ReportQuantity = z.infer<typeof quantitySchema>;
