import { z } from "zod";
import Decimal from "decimal.js";
import {
  BaseQuerySchema,
  BaseParamsSchema,
  BaseCreateSchema,
  BaseUpdateSchema,
} from "@/shared/base/BaseValidator";
import { MealSlotEnum } from "@/shared/constants/enum";

const IsoDateSchema = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, "Ngày phải theo định dạng YYYY-MM-DD");

const MealPlanItemInputSchema = z.object({
  recipeId: z.uuid(),
  date: IsoDateSchema,
  mealType: z.string().trim().min(1).max(50),
  servings: z.number().int().min(1).max(100).optional(),
  note: z.string().trim().nullable().optional(),
});

export const CreateMealPlanSchema = BaseCreateSchema.extend({
  name: z.string().trim().min(1).max(200),
  householdId: z.uuid().nullable().optional(),
  startDate: IsoDateSchema,
  endDate: IsoDateSchema,
  note: z.string().trim().nullable().optional(),
  items: z.array(MealPlanItemInputSchema).optional(),
}).refine((data) => data.endDate >= data.startDate, {
  message: "Ngày kết thúc phải lớn hơn hoặc bằng ngày bắt đầu",
  path: ["endDate"],
});

export const UpdateMealPlanSchema = BaseUpdateSchema.extend({
  name: z.string().trim().min(1).max(200).optional(),
  householdId: z.uuid().nullable().optional(),
  startDate: IsoDateSchema.optional(),
  endDate: IsoDateSchema.optional(),
  note: z.string().trim().nullable().optional(),
  items: z.array(MealPlanItemInputSchema).optional(),
}).refine(
  (data) => !data.startDate || !data.endDate || data.endDate >= data.startDate,
  {
    message: "Ngày kết thúc phải lớn hơn hoặc bằng ngày bắt đầu",
    path: ["endDate"],
  },
);

export const MealPlanQuerySchema = BaseQuerySchema.extend({
  householdId: z.uuid().optional(),
  startDate: IsoDateSchema.optional(),
  endDate: IsoDateSchema.optional(),
});

export const MealPlanParamsSchema = BaseParamsSchema;

export const CreateMealPlanItemSchema = BaseCreateSchema.extend({
  mealPlanId: z.uuid(),
  recipeId: z.uuid(),
  date: IsoDateSchema,
  mealType: z.string().trim().min(1).max(50),
  servings: z.number().int().min(1).max(100).optional(),
  note: z.string().trim().nullable().optional(),
});

export const UpdateMealPlanItemSchema = BaseUpdateSchema.extend({
  recipeId: z.uuid().optional(),
  date: IsoDateSchema.optional(),
  mealType: z.string().trim().min(1).max(50).optional(),
  servings: z.number().int().min(1).max(100).optional(),
  note: z.string().trim().nullable().optional(),
});

export type CreateMealPlanDto = z.infer<typeof CreateMealPlanSchema>;
export type UpdateMealPlanDto = z.infer<typeof UpdateMealPlanSchema>;
export type MealPlanQueryDto = z.infer<typeof MealPlanQuerySchema>;
export type MealPlanParamsDto = z.infer<typeof MealPlanParamsSchema>;
export type CreateMealPlanItemDto = z.infer<typeof CreateMealPlanItemSchema>;
export type UpdateMealPlanItemDto = z.infer<typeof UpdateMealPlanItemSchema>;

export const ValidDateSchema = z.iso.date().refine(
  (value) => Number(value.slice(0, 4)) >= 1000 && Number(value.slice(0, 4)) <= 9998,
  "Ngày nằm ngoài phạm vi hỗ trợ",
);
export const WeekStartSchema = ValidDateSchema.refine(
  (value) => new Date(`${value}T00:00:00.000Z`).getUTCDay() === 1,
  "Ngày bắt đầu tuần phải là thứ Hai",
);

export const WeeklyMealPlanQuerySchema = z.object({
  weekStart: WeekStartSchema,
});

export const AddWeeklyMealItemSchema = BaseCreateSchema.extend({
  weekStart: WeekStartSchema,
  recipeId: z.uuid(),
  date: ValidDateSchema,
  mealType: z.enum(MealSlotEnum),
  servings: z.number().int().min(1).max(100).default(1),
  note: z.string().trim().max(2000).nullable().optional(),
});

export const EditWeeklyMealItemSchema = BaseUpdateSchema.extend({
  recipeId: z.uuid().optional(),
  date: ValidDateSchema.optional(),
  mealType: z.enum(MealSlotEnum).optional(),
  servings: z.number().int().min(1).max(100).optional(),
  note: z.string().trim().max(2000).nullable().optional(),
});

export type AddWeeklyMealItemDto = z.infer<typeof AddWeeklyMealItemSchema>;
export type EditWeeklyMealItemDto = z.infer<typeof EditWeeklyMealItemSchema>;

const MealPlanRequirementsBodySchema = z.object({
  creatorId: z.uuid().optional(),
  weekStart: WeekStartSchema,
  itemIds: z.array(z.uuid()).min(1).max(100).refine(
    (ids) => new Set(ids).size === ids.length, "Món được chọn bị trùng",
  ),
  optionalIngredientIds: z.array(z.uuid()).max(500).refine(
    (ids) => new Set(ids).size === ids.length, "Nguyên liệu tùy chọn bị trùng",
  ).default([]),
}).strict();

export const MealPlanRequirementsSchema = MealPlanRequirementsBodySchema.transform(
  ({ weekStart, itemIds, optionalIngredientIds }) => ({ weekStart, itemIds, optionalIngredientIds }),
);

export const MealPlanShoppingSchema = MealPlanRequirementsBodySchema.extend({
  requestId: z.uuid(),
  revision: z.string().regex(/^[a-f0-9]{64}$/),
  name: z.string().trim().min(1).max(255),
  shoppingDate: ValidDateSchema,
  items: z.array(z.object({
    ingredientId: z.uuid(),
    quantity: z.number().finite().positive().max(99999999.99)
      .refine((value) => new Decimal(value).decimalPlaces() <= 2, "Số lượng tối đa 2 chữ số thập phân"),
  }).strict()).min(1).max(500).refine(
    (items) => new Set(items.map((item) => item.ingredientId)).size === items.length,
    "Nguyên liệu bị trùng",
  ),
}).strict().transform(({ weekStart, itemIds, optionalIngredientIds, requestId, revision, name, shoppingDate, items }) => ({
  weekStart, itemIds, optionalIngredientIds, requestId, revision, name, shoppingDate, items,
}));

export type MealPlanRequirementsDto = z.infer<typeof MealPlanRequirementsSchema>;
export type MealPlanShoppingDto = z.infer<typeof MealPlanShoppingSchema>;
