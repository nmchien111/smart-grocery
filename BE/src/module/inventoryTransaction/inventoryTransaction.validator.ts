import { z } from "zod";
import {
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

export const InventoryTransactionQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  size: z.coerce.number().int().min(1).max(100).default(20),
  fromDate: z.iso.date().optional(),
  toDate: z.iso.date().optional(),
}).refine(
  ({ fromDate, toDate }) => !fromDate || !toDate || fromDate < toDate,
  { path: ["toDate"], message: "Ngày kết thúc phải sau ngày bắt đầu" },
);

export const InventoryTransactionParamsSchema = BaseParamsSchema;

export type CreateInventoryTransactionDto = z.infer<typeof CreateInventoryTransactionSchema>;
export type UpdateInventoryTransactionDto = z.infer<typeof UpdateInventoryTransactionSchema>;
export type InventoryTransactionQueryDto = z.infer<typeof InventoryTransactionQuerySchema>;
export type InventoryTransactionParamsDto = z.infer<typeof InventoryTransactionParamsSchema>;
