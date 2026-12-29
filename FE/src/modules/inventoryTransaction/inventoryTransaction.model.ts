import type { Entity, User } from "@/shared/base/entity";
import type {
  InventoryTransactionRefTypeEnum,
  InventoryTransactionTypeEnum,
  InventoryWasteReasonEnum,
} from "@/shared/constants/enum";
import type { Attribute } from "@/modules/attribute";
import type { Ingredient } from "@/modules/ingredient/ingredient.model";
import type { ApiRequestQuery } from "@/shared/interfaces/api";

export interface InventoryTransaction extends Omit<Entity, "note" | "tempId" | "updatedAt"> {
  note: string | null;
  tempId?: string | null;
  updatedAt: string | null;
  householdId: string;
  fridgeItemId: string;
  ingredientId: string;
  unitId: string;
  transactionType: InventoryTransactionTypeEnum;
  wasteReason: InventoryWasteReasonEnum | null;
  quantityBefore: string;
  quantityDelta: string;
  quantityAfter: string;
  unitCost: string | null;
  valueDelta: string | null;
  referenceType: InventoryTransactionRefTypeEnum | null;
  referenceId: string | null;
  referenceDetailId: string | null;
  actorId: string | null;
  ingredient?: Pick<Ingredient, "id" | "name"> | null;
  unit?: Pick<Attribute, "id" | "name"> | null;
  actor?: Pick<User, "id" | "name"> | null;
}

export interface InventoryTransactionQuery extends Pick<ApiRequestQuery, "page" | "size"> {
  page: number;
  size: number;
  fromDate?: string;
  toDate?: string;
}
