import { Entity } from "@/shared/base/entity";
import { ShoppingListStatusEnum } from "@/shared/constants/enum";
import { ApiRequestQuery } from "@/shared/interfaces/api";
import { Attribute } from "../attribute";

export interface ShoppingListQuery extends ApiRequestQuery {
  householdId?: string;
  status?: ShoppingListStatusEnum;
  moreQuery?: Record<string, unknown>;
}

export interface ShoppingListItemQuery extends ApiRequestQuery {
  shoppingListId?: string;
  isPurchased?: boolean;
}

export interface HouseholdSummary {
  id: string;
  name: string;
  code?: string | null;
  status?: string;
}

export interface IngredientSummary {
  id: string;
  name: string;
  baseUnitId?: string | null;
  categoryId?: string | null;
}

export interface ShoppingListItem extends Entity {
  shoppingListId: string;
  ingredientId: string;
  unitId: string;
  quantity: number | string;
  totalPrice: number | string;
  isPurchased: boolean;

  ingredient?: IngredientSummary | null;
  unit?: Attribute | null;
}

export interface ShoppingList extends Entity {
  name: string;
  description: string;
  status: ShoppingListStatusEnum;
  householdId: string;

  houseHold?: HouseholdSummary | null;
  shoppingListItems?: ShoppingListItem[];
  totalAmount?: number | string | null;

  // Tùy chọn phục vụ hiển thị nhanh ở UI (nếu BE/store tổng hợp)
  checkedCount?: number;
  totalItemsCount?: number;
}
export interface CreateShoppingListPayload {
  householdId: string;
  name: string;
  description?: string;
  status?: ShoppingListStatusEnum;
}

export interface UpdateShoppingListPayload {
  name?: string;
  description?: string;
  status?: ShoppingListStatusEnum;
}

export interface CreateShoppingListItemPayload {
  shoppingListId: string;
  ingredientId: string;
  unitId: string;
  quantity: number;
  totalPrice?: number;
  isPurchased?: boolean;
}

export interface UpdateShoppingListItemPayload {
  ingredientId?: string;
  unitId?: string;
  quantity?: number;
  totalPrice?: number;
  isPurchased?: boolean;
}
