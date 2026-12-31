import { Entity } from "@/shared/base/entity";
import { ShoppingListStatusEnum } from "@/shared/constants/enum";
import { ApiRequestQuery } from "@/shared/interfaces/api";
import { Attribute } from "../attribute";

export interface ShoppingListQuery extends ApiRequestQuery {
  householdId?: string;
  status?: ShoppingListStatusEnum;
  fromDate?: string;
  toDate?: string;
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
  shoppingDate: string | null;

  houseHold?: HouseholdSummary | null;
  shoppingListItems?: ShoppingListItem[];
  totalAmount?: number | string | null;

  // Tùy chọn phục vụ hiển thị nhanh ở UI (nếu BE/store tổng hợp)
  checkedCount?: number;
  totalItemsCount?: number;
}
export const getItemProgress = (item: ShoppingList) => {
  const hasStats =
    typeof item.totalItemsCount === "number" ||
    typeof item.checkedCount === "number" ||
    Array.isArray(item.shoppingListItems);

  if (!hasStats) {
    return null;
  }

  const total = item.totalItemsCount ?? item.shoppingListItems?.length ?? 0;
  const checked =
    item.checkedCount ?? item.shoppingListItems?.filter((i) => i.isPurchased).length ?? 0;
  const percent = total > 0 ? Math.round((checked / total) * 100) : 0;

  return { total, checked, percent };
};

export interface CreateShoppingListPayload {
  householdId: string;
  name: string;
  description?: string;
  status?: ShoppingListStatusEnum;
  shoppingDate: string;
}

export interface UpdateShoppingListPayload {
  name?: string;
  description?: string;
  status?: ShoppingListStatusEnum;
  shoppingDate?: string;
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
