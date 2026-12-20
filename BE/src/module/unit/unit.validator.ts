import { z } from "zod";
import {
  BaseQuerySchema,
  BaseParamsSchema,
  BaseCreateSchema,
  BaseUpdateSchema,
} from "@/shared/base/BaseValidator";

export const CreateUnitSchema = BaseCreateSchema.extend({
  name: z.string().trim().min(1).max(150),
  categoryId: z.uuid().nullable().optional(),
  defaultUnitId: z.uuid(),
  defaultShelfLifeDays: z.number().int().min(0).nullable().optional(),
  storageTip: z.string().trim().nullable().optional(),
  isVerified: z.boolean().optional(),
});

export const UpdateUnitSchema = BaseUpdateSchema.extend({
  name: z.string().trim().min(1).max(150).optional(),
  categoryId: z.uuid().nullable().optional(),
  defaultUnitId: z.uuid().optional(),
  defaultShelfLifeDays: z.number().int().min(0).nullable().optional(),
  storageTip: z.string().trim().nullable().optional(),
  isVerified: z.boolean().optional(),
});

export const UnitQuerySchema = BaseQuerySchema;

export const UnitParamsSchema = BaseParamsSchema;

export type CreateUnitDto = z.infer<typeof CreateUnitSchema>;
export type UpdateUnitDto = z.infer<typeof UpdateUnitSchema>;
export type UnitQueryDto = z.infer<typeof UnitQuerySchema>;
export type UnitParamsDto = z.infer<typeof UnitParamsSchema>;
