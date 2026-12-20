import { z } from "zod";
import {
  BaseQuerySchema,
  BaseParamsSchema,
  BaseCreateSchema,
  BaseUpdateSchema,
} from "@/shared/base/BaseValidator";

export const CreateFridgeItemSchema = BaseCreateSchema.extend({
  name: z.string().trim().min(1).max(150),
  categoryId: z.uuid().nullable().optional(),
  defaultUnitId: z.uuid(),
  defaultShelfLifeDays: z.number().int().min(0).nullable().optional(),
  storageTip: z.string().trim().nullable().optional(),
  isVerified: z.boolean().optional(),
});

export const UpdateFridgeItemSchema = BaseUpdateSchema.extend({
  name: z.string().trim().min(1).max(150).optional(),
  categoryId: z.uuid().nullable().optional(),
  defaultUnitId: z.uuid().optional(),
  defaultShelfLifeDays: z.number().int().min(0).nullable().optional(),
  storageTip: z.string().trim().nullable().optional(),
  isVerified: z.boolean().optional(),
});

export const FridgeItemQuerySchema = BaseQuerySchema;

export const FridgeItemParamsSchema = BaseParamsSchema;

export type CreateFridgeItemDto = z.infer<typeof CreateFridgeItemSchema>;
export type UpdateFridgeItemDto = z.infer<typeof UpdateFridgeItemSchema>;
export type FridgeItemQueryDto = z.infer<typeof FridgeItemQuerySchema>;
export type FridgeItemParamsDto = z.infer<typeof FridgeItemParamsSchema>;
