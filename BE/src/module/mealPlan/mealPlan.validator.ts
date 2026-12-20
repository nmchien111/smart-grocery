import { z } from "zod";
import {
  BaseQuerySchema,
  BaseParamsSchema,
  BaseCreateSchema,
  BaseUpdateSchema,
} from "@/shared/base/BaseValidator";

export const CreateMealPlanSchema = BaseCreateSchema.extend({
  name: z.string().trim().min(1).max(150),
  categoryId: z.uuid().nullable().optional(),
  defaultUnitId: z.uuid(),
  defaultShelfLifeDays: z.number().int().min(0).nullable().optional(),
  storageTip: z.string().trim().nullable().optional(),
  isVerified: z.boolean().optional(),
});

export const UpdateMealPlanSchema = BaseUpdateSchema.extend({
  name: z.string().trim().min(1).max(150).optional(),
  categoryId: z.uuid().nullable().optional(),
  defaultUnitId: z.uuid().optional(),
  defaultShelfLifeDays: z.number().int().min(0).nullable().optional(),
  storageTip: z.string().trim().nullable().optional(),
  isVerified: z.boolean().optional(),
});

export const MealPlanQuerySchema = BaseQuerySchema;

export const MealPlanParamsSchema = BaseParamsSchema;

export type CreateMealPlanDto = z.infer<typeof CreateMealPlanSchema>;
export type UpdateMealPlanDto = z.infer<typeof UpdateMealPlanSchema>;
export type MealPlanQueryDto = z.infer<typeof MealPlanQuerySchema>;
export type MealPlanParamsDto = z.infer<typeof MealPlanParamsSchema>;
