import { z } from "zod";
import { BaseCreateSchema } from "@/shared/base/BaseValidator";
import { MealSlotEnum } from "@/shared/constants/enum";
import { ValidDateSchema, WeekStartSchema } from "@/module/mealPlan/mealPlan.validator";
import { weekEnd } from "@/module/mealPlan/mealPlan.week";

const slotSchema = z.object({
  date: ValidDateSchema,
  mealType: z.enum(MealSlotEnum),
  servings: z.number().int().min(1).max(100),
});

const consentFields = {
  includeOwnDietaryProfile: z.boolean(),
  consentedMemberIds: z.array(z.uuid()).max(50).refine(
    (ids) => new Set(ids).size === ids.length,
    "Thành viên không được trùng lặp",
  ),
};

export const SuggestMealPlanSchema = BaseCreateSchema.extend({
  weekStart: WeekStartSchema,
  slots: z.array(slotSchema).min(1).max(28),
  geminiConsent: z.literal(true),
  ...consentFields,
  includeFridgeContext: z.boolean().default(false),
}).superRefine((value, ctx) => {
  if (!WeekStartSchema.safeParse(value.weekStart).success) return;
  const end = weekEnd(value.weekStart);
  const seen = new Set<string>();
  for (const [index, slot] of value.slots.entries()) {
    if (slot.date < value.weekStart || slot.date > end) {
      ctx.addIssue({ code: "custom", path: ["slots", index, "date"], message: "Ngày phải thuộc tuần" });
    }
    const key = `${slot.date}:${slot.mealType}`;
    if (seen.has(key)) ctx.addIssue({ code: "custom", path: ["slots", index], message: "Bữa bị trùng" });
    seen.add(key);
  }
});

export const ConfirmMealPlanSchema = BaseCreateSchema.extend({
  weekStart: WeekStartSchema,
  ...consentFields,
  items: z.array(slotSchema.extend({
    recipeId: z.uuid(),
    note: z.string().trim().max(2000).nullable().optional(),
    allergyAcknowledged: z.literal(true),
  })).min(1).max(28),
}).superRefine((value, ctx) => {
  if (!WeekStartSchema.safeParse(value.weekStart).success) return;
  const end = weekEnd(value.weekStart);
  const seen = new Set<string>();
  for (const [index, item] of value.items.entries()) {
    if (item.date < value.weekStart || item.date > end) {
      ctx.addIssue({ code: "custom", path: ["items", index, "date"], message: "Ngày phải thuộc tuần" });
    }
    const key = `${item.date}:${item.mealType}:${item.recipeId}`;
    if (seen.has(key)) ctx.addIssue({ code: "custom", path: ["items", index], message: "Món bị trùng" });
    seen.add(key);
  }
});

export type SuggestMealPlanDto = z.infer<typeof SuggestMealPlanSchema>;
export type ConfirmMealPlanDto = z.infer<typeof ConfirmMealPlanSchema>;
