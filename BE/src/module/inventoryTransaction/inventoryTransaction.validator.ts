import { z } from "zod";
import {
  BaseQuerySchema,
  BaseParamsSchema,
  BaseCreateSchema,
  BaseUpdateSchema,
} from "@/shared/base/BaseValidator";

export const CreateInventoryTransactionSchema = BaseCreateSchema.extend({
  name: z.string().trim().min(1).max(150),
  categoryId: z.uuid().nullable().optional(),
  defaultUnitId: z.uuid(),
  defaultShelfLifeDays: z.number().int().min(0).nullable().optional(),
  storageTip: z.string().trim().nullable().optional(),
  isVerified: z.boolean().optional(),
});

export const UpdateInventoryTransactionSchema = BaseUpdateSchema.extend({
  name: z.string().trim().min(1).max(150).optional(),
  categoryId: z.uuid().nullable().optional(),
  defaultUnitId: z.uuid().optional(),
  defaultShelfLifeDays: z.number().int().min(0).nullable().optional(),
  storageTip: z.string().trim().nullable().optional(),
  isVerified: z.boolean().optional(),
});

export const InventoryTransactionQuerySchema = BaseQuerySchema;

export const InventoryTransactionParamsSchema = BaseParamsSchema;

export type CreateInventoryTransactionDto = z.infer<typeof CreateInventoryTransactionSchema>;
export type UpdateInventoryTransactionDto = z.infer<typeof UpdateInventoryTransactionSchema>;
export type InventoryTransactionQueryDto = z.infer<typeof InventoryTransactionQuerySchema>;
export type InventoryTransactionParamsDto = z.infer<typeof InventoryTransactionParamsSchema>;
