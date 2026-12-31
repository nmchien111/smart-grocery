import { z } from "zod";
import {
  BaseQuerySchema,
  BaseParamsSchema,
  BaseCreateSchema,
  BaseUpdateSchema,
} from "@/shared/base/BaseValidator";
import { ShoppingListStatusEnum, StorageLocationEnum } from "@/shared/constants/enum";

export const CreateShoppingListSchema = BaseCreateSchema.extend({
  name: z.string().trim().min(1).max(255),
  description: z.string().trim().default(""),
  householdId: z.uuid(),
  shoppingDate: z.iso.date(),
});

export const UpdateShoppingListSchema = BaseUpdateSchema.extend({
  name: z.string().trim().min(1).max(255).optional(),
  description: z.string().trim().optional(),
  status: z.enum(ShoppingListStatusEnum).optional(),
  shoppingDate: z.iso.date().optional(),
});

export const ShoppingListQuerySchema = BaseQuerySchema.extend({
  page: z.coerce.number().int().min(1).default(1),
  size: z.coerce.number().int().min(1).max(100).default(20),
  status: z.enum(ShoppingListStatusEnum).optional(),
  fromDate: z.iso.date().optional(),
  toDate: z.iso.date().optional(),
}).refine(
  ({ fromDate, toDate }) => !fromDate || !toDate || fromDate <= toDate,
  { path: ["toDate"], message: "Ngày kết thúc phải từ ngày bắt đầu trở đi" },
);

export const ShoppingListParamsSchema = BaseParamsSchema;

const itemQuantity = z.number().positive().max(99999999.99).multipleOf(0.01);
const itemPrice = z.number().min(0).max(9999999999999.99).multipleOf(0.01);

export const ShoppingListItemParamsSchema = ShoppingListParamsSchema.extend({
  itemId: z.uuid(),
});

export const CreateShoppingListItemSchema = z.object({
  ingredientId: z.uuid(),
  unitId: z.uuid(),
  quantity: itemQuantity,
  totalPrice: itemPrice.optional(),
  isPurchased: z.boolean().optional(),
});

export const UpdateShoppingListItemSchema = CreateShoppingListItemSchema.partial();

export const ShoppingListItemQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  size: z.coerce.number().int().min(1).max(100).default(20),
});

export const CompleteShoppingListSchema = z.object({
  confirmUnpurchased: z.boolean(),
  confirmedZeroPriceItemIds: z.array(z.uuid()).refine(
    (ids) => new Set(ids).size === ids.length,
    "Món được xác nhận giá 0 đồng bị trùng",
  ).optional(),
  creatorId: z.uuid().optional(),
  items: z.array(z.object({
    itemId: z.uuid(),
    batches: z.array(z.object({
      quantity: itemQuantity,
      price: itemPrice,
      location: z.enum(StorageLocationEnum),
      expiryDate: z.iso.date(),
    }).strict()).min(1),
  }).strict()),
}).strict().transform(({ confirmUnpurchased, confirmedZeroPriceItemIds, items }) => ({
  confirmUnpurchased,
  ...(confirmedZeroPriceItemIds === undefined ? {} : { confirmedZeroPriceItemIds }),
  items,
}));

export type CreateShoppingListDto = z.infer<typeof CreateShoppingListSchema>;
export type UpdateShoppingListDto = z.infer<typeof UpdateShoppingListSchema>;
export type ShoppingListQueryDto = z.infer<typeof ShoppingListQuerySchema>;
export type ShoppingListParamsDto = z.infer<typeof ShoppingListParamsSchema>;
export type CreateShoppingListItemDto = z.infer<typeof CreateShoppingListItemSchema>;
export type UpdateShoppingListItemDto = z.infer<typeof UpdateShoppingListItemSchema>;
export type ShoppingListItemQueryDto = z.infer<typeof ShoppingListItemQuerySchema>;
export type CompleteShoppingListDto = z.infer<typeof CompleteShoppingListSchema>;
