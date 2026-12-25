import { z } from "zod";
import {
  BaseQuerySchema,
  BaseParamsSchema,
  BaseCreateSchema,
  BaseUpdateSchema,
} from "@/shared/base/BaseValidator";

export const CreateDietaryProfileSchema = BaseCreateSchema.extend({
  name: z.string().trim().min(1).max(150),
  categoryId: z.uuid().nullable().optional(),
  defaultUnitId: z.uuid(),
  defaultShelfLifeDays: z.number().int().min(0).nullable().optional(),
  storageTip: z.string().trim().nullable().optional(),
  isVerified: z.boolean().optional(),
});

export const UpdateDietaryProfileSchema = BaseUpdateSchema.extend({
  name: z.string().trim().min(1).max(150).optional(),
  categoryId: z.uuid().nullable().optional(),
  defaultUnitId: z.uuid().optional(),
  defaultShelfLifeDays: z.number().int().min(0).nullable().optional(),
  storageTip: z.string().trim().nullable().optional(),
  isVerified: z.boolean().optional(),
});

export const DietaryProfileQuerySchema = BaseQuerySchema;

export const DietaryProfileParamsSchema = BaseParamsSchema;

export type CreateDietaryProfileDto = z.infer<typeof CreateDietaryProfileSchema>;
export type UpdateDietaryProfileDto = z.infer<typeof UpdateDietaryProfileSchema>;
export type DietaryProfileQueryDto = z.infer<typeof DietaryProfileQuerySchema>;
export type DietaryProfileParamsDto = z.infer<typeof DietaryProfileParamsSchema>;
