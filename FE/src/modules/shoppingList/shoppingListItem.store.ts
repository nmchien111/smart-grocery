import { useQuery } from "@tanstack/react-query";

import { getData } from "@/shared/api/apiClient";
import { apiEndpoint } from "@/shared/constants/apiEndpoint";

import type { ShoppingListItem } from "./shoppingList.model";

type UseShoppingListItemsParams = {
  listId?: string;
  userId?: string;
  householdId?: string;
  page: number;
  size: number;
  enabled: boolean;
};

export function useShoppingListItems({
  listId,
  userId,
  householdId,
  page,
  size,
  enabled,
}: UseShoppingListItemsParams) {
  return useQuery({
    queryKey: ["shoppingListItems", { userId, householdId, listId, page, size }],

    enabled: enabled && !!listId && !!userId && !!householdId,

    queryFn: async () => {
      if (!listId) {
        throw new Error("Thiếu ID danh sách mua sắm");
      }

      const response = await getData<ShoppingListItem[]>(apiEndpoint.shoppingList.items(listId), {
        page,
        size,
      });

      if (!Array.isArray(response.data) || !response.pagination) {
        throw new Error("Dữ liệu món trong danh sách không hợp lệ");
      }

      return {
        items: response.data,
        pagination: response.pagination,
      };
    },
  });
}
