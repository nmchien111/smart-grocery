import { z } from "zod";
import {
  BaseQuerySchema,
  BaseParamsSchema,
  BaseCreateSchema,
  BaseUpdateSchema,
} from "@/shared/base/BaseValidator";

const IngredientUnitSchema = z.object({
  id: z.uuid().optional(),
  unitId: z.uuid(),
  conversionRate: z.string().regex(/^(?:0|[1-9]\d{0,11})(?:\.\d{1,6})?$/)
    .refine((value) => Number(value) > 0),
});

const IngredientUnitsSchema = z.array(IngredientUnitSchema).max(100).superRefine((units, ctx) => {
  const ids = new Set<string>();
  const unitIds = new Set<string>();
  units.forEach((unit, index) => {
    if (unitIds.has(unit.unitId) || (unit.id && ids.has(unit.id))) {
      ctx.addIssue({ code: "custom", path: [index, "unitId"], message: "Đơn vị bị trùng" });
    }
    unitIds.add(unit.unitId);
    if (unit.id) ids.add(unit.id);
  });
});

export const CreateIngredientSchema = BaseCreateSchema.extend({
  name: z.string().trim().min(1).max(150),
  categoryId: z.uuid().nullable().optional(),
  baseUnitId: z.uuid(),
  defaultShelfLifeDays: z.number().int().min(0).nullable().optional(),
  storageTip: z.string().trim().nullable().optional(),
  isVerified: z.boolean().optional(),
  units: IngredientUnitsSchema.optional(),
});

export const UpdateIngredientSchema = BaseUpdateSchema.extend({
  name: z.string().trim().min(1).max(150).optional(),
  categoryId: z.uuid().nullable().optional(),
  baseUnitId: z.uuid().optional(),
  defaultShelfLifeDays: z.number().int().min(0).nullable().optional(),
  storageTip: z.string().trim().nullable().optional(),
  isVerified: z.boolean().optional(),
  units: IngredientUnitsSchema.optional(),
});

export const IngredientQuerySchema = BaseQuerySchema;

export const IngredientParamsSchema = BaseParamsSchema;

export type CreateIngredientDto = z.infer<typeof CreateIngredientSchema>;
export type UpdateIngredientDto = z.infer<typeof UpdateIngredientSchema>;
export type IngredientQueryDto = z.infer<typeof IngredientQuerySchema>;
export type IngredientParamsDto = z.infer<typeof IngredientParamsSchema>;
