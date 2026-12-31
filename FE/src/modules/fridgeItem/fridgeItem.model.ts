import { Entity } from "@/shared/base/entity";
import { ApiRequestQuery } from "@/shared/interfaces/api";
import {
  ExpiryAlertLevelEnum,
  FridgeItemStatusEnum,
  InventoryWasteReasonEnum,
  StorageLocationEnum,
} from "@/shared/constants/enum";
import { Attribute } from "../attribute";

export { InventoryWasteReasonEnum } from "@/shared/constants/enum";

export interface FridgeItemIngredientRef {
  id: string;
  name: string;
  categoryId?: string | null;
  category?: Attribute | null;
}

export interface FridgeItemQuery extends ApiRequestQuery {
  householdId?: string;
  location?: StorageLocationEnum;
  status?: FridgeItemStatusEnum;
  expiryAlertLevel?: ExpiryAlertLevelEnum;
  ingredientId?: string;
  moreQuery?: Record<string, unknown>;
}

export interface FridgeItem extends Entity {
  householdId: string;
  ingredientId: string;
  unitId: string;

  quantity: number | string;
  location: StorageLocationEnum;
  price: number | string;

  expiryDate?: string | null;
  shoppingListItemId?: string | null;

  status?: FridgeItemStatusEnum;
  ingredient?: FridgeItemIngredientRef | null;
  unit?: Attribute | null;
}

export interface CreateFridgeItemPayload {
  householdId: string;
  ingredientId: string;
  unitId: string;
  quantity: number;
  location: StorageLocationEnum;
  price: number;
  expiryDate?: string | null;
  shoppingListItemId?: string | null;
}

export interface UpdateFridgeItemPayload extends Partial<CreateFridgeItemPayload> {
  id: string;
  status?: FridgeItemStatusEnum;
}

export interface ConsumeFridgeItemPayload {
  id: string;
  quantity: number;
}

export interface WasteFridgeItemPayload {
  id: string;
  quantity: number;
  reason: InventoryWasteReasonEnum;
  note?: string;
}

export const canWithdrawFridgeItem = (item: FridgeItem) =>
  Number.isFinite(Number(item.quantity)) &&
  Number(item.quantity) > 0 &&
  (item.status === FridgeItemStatusEnum.AVAILABLE || item.status === FridgeItemStatusEnum.EXPIRED);

export const FRIDGE_STORAGE_LOCATION_META: Record<
  StorageLocationEnum,
  {
    label: string;
    shortLabel: string;
    icon: string;
    tagColor: "cyan" | "blue" | "gold";
    accentClass: string;
  }
> = {
  [StorageLocationEnum.FREEZER]: {
    label: "Ngăn đông",
    shortLabel: "Đông",
    icon: "solar:snowflake-linear",
    tagColor: "cyan",
    accentClass: "border-l-4 border-l-cyan-500",
  },
  [StorageLocationEnum.FRIDGE]: {
    label: "Ngăn lạnh",
    shortLabel: "Lạnh",
    icon: "solar:fridge-linear",
    tagColor: "blue",
    accentClass: "border-l-4 border-l-blue-500",
  },
  [StorageLocationEnum.PANTRY]: {
    label: "Tủ khô",
    shortLabel: "Khô",
    icon: "solar:box-linear",
    tagColor: "gold",
    accentClass: "border-l-4 border-l-amber-500",
  },
};

export const FRIDGE_STORAGE_TABS: Array<{
  label: string;
  value: StorageLocationEnum;
}> = [
  { label: "Ngăn đông", value: StorageLocationEnum.FREEZER },
  { label: "Ngăn lạnh", value: StorageLocationEnum.FRIDGE },
  { label: "Tủ khô", value: StorageLocationEnum.PANTRY },
];
