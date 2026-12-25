import { z } from "zod";
import {
  BaseQuerySchema,
  BaseParamsSchema,
  BaseCreateSchema,
  BaseUpdateSchema,
} from "@/shared/base/BaseValidator";

export const CreateShoppingListSchema = BaseCreateSchema.extend({
  name: z.string().trim().min(1).max(150),
  categoryId: z.uuid().nullable().optional(),
  defaultUnitId: z.uuid(),
  defaultShelfLifeDays: z.number().int().min(0).nullable().optional(),
  storageTip: z.string().trim().nullable().optional(),
  isVerified: z.boolean().optional(),
});

export const UpdateShoppingListSchema = BaseUpdateSchema.extend({
  name: z.string().trim().min(1).max(150).optional(),
  categoryId: z.uuid().nullable().optional(),
  defaultUnitId: z.uuid().optional(),
  defaultShelfLifeDays: z.number().int().min(0).nullable().optional(),
  storageTip: z.string().trim().nullable().optional(),
  isVerified: z.boolean().optional(),
});

export const ShoppingListQuerySchema = BaseQuerySchema;

export const ShoppingListParamsSchema = BaseParamsSchema;

export type CreateShoppingListDto = z.infer<typeof CreateShoppingListSchema>;
export type UpdateShoppingListDto = z.infer<typeof UpdateShoppingListSchema>;
export type ShoppingListQueryDto = z.infer<typeof ShoppingListQuerySchema>;
export type ShoppingListParamsDto = z.infer<typeof ShoppingListParamsSchema>;
