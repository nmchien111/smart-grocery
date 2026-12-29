import { z } from "zod";
import {
  BaseParamsSchema,
  BaseCreateSchema,
  BaseUpdateSchema,
} from "@/shared/base/BaseValidator";
import { InventoryWasteReasonEnum, StorageLocationEnum } from "@/shared/constants/enum";
import Decimal from "decimal.js";

export const CreateFridgeItemSchema = BaseCreateSchema.extend({
  householdId: z.uuid(),
  ingredientId: z.uuid(),
  unitId: z.uuid(),
  shoppingListItemId: z.uuid(),
  quantity: z.coerce.number().positive().default(1),
  expiryDate: z.coerce.date().nullable().optional(),
  location: z.enum(StorageLocationEnum),
  price: z.coerce.number().min(0).default(0),
});

export const UpdateFridgeItemSchema = BaseUpdateSchema.extend({
  ingredientId: z.uuid().optional(),
  unitId: z.uuid().optional(),
  shoppingListItemId: z.uuid().optional(),
  quantity: z.coerce.number().positive().optional(),
  expiryDate: z.coerce.date().nullable().optional(),
  location: z.enum(StorageLocationEnum).optional(),
  price: z.coerce.number().min(0).optional(),
});

export const MoveFridgeItemLocationSchema = z.object({
  location: z.enum(StorageLocationEnum),
});

export const ConsumeFridgeItemSchema = z.object({
  quantity: z.coerce.number().finite().positive().max(99999999.99)
    .refine((value) => new Decimal(value).decimalPlaces() <= 2),
});

export const WasteFridgeItemSchema = z.object({
  quantity: z.number().finite().positive().max(99999999.99)
    .refine((value) => new Decimal(value).decimalPlaces() <= 2),
  reason: z.enum(InventoryWasteReasonEnum),
  note: z.string().trim().min(1).max(500).optional(),
});

export const FridgeItemQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  size: z.coerce.number().int().min(1).max(100).default(20),
  location: z.enum(StorageLocationEnum).optional(),
  keyword: z.string().trim().max(100).optional(),
});

export const FridgeItemParamsSchema = BaseParamsSchema;

export type CreateFridgeItemDto = z.infer<typeof CreateFridgeItemSchema>;
export type UpdateFridgeItemDto = z.infer<typeof UpdateFridgeItemSchema>;
export type MoveFridgeItemLocationDto = z.infer<
  typeof MoveFridgeItemLocationSchema
>;
export type FridgeItemQueryDto = z.infer<typeof FridgeItemQuerySchema>;
export type ConsumeFridgeItemDto = z.infer<typeof ConsumeFridgeItemSchema>;
export type WasteFridgeItemDto = z.infer<typeof WasteFridgeItemSchema>;
export type FridgeItemParamsDto = z.infer<typeof FridgeItemParamsSchema>;
