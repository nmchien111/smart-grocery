import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { deleteData, getData, postData, putData } from "@/shared/api/apiClient";
import { apiEndpoint } from "@/shared/constants/apiEndpoint";

import type { ShoppingListItem } from "./shoppingList.model";

type SaveShoppingListItemPayload = {
  ingredientId: string;
  unitId: string;
  quantity: number;
  totalPrice?: number;
};

export function useSaveShoppingListItem(listId: string, itemId?: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (payload: SaveShoppingListItemPayload) =>
      itemId
        ? putData<ShoppingListItem>(
            `${apiEndpoint.shoppingList.items(listId)}/${encodeURIComponent(itemId)}`,
            payload,
          )
        : postData<ShoppingListItem>(apiEndpoint.shoppingList.items(listId), payload),
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ["shoppingListItems", { listId }] }),
        queryClient.invalidateQueries({ queryKey: ["shoppingLists"] }),
      ]);
    },
  });
}

export function useUpdateShoppingListItemPurchased(listId?: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ itemId, isPurchased }: { itemId: string; isPurchased: boolean }) => {
      if (!listId) throw new Error("Thiếu ID danh sách mua sắm");
      return putData<ShoppingListItem>(
        `${apiEndpoint.shoppingList.items(listId)}/${encodeURIComponent(itemId)}`,
        { isPurchased },
      );
    },
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ["shoppingListItems", { listId }] }),
        queryClient.invalidateQueries({ queryKey: ["shoppingLists"] }),
      ]);
    },
  });
}

export function useDeleteShoppingListItem(listId?: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (itemId: string) => {
      if (!listId) throw new Error("Thiếu ID danh sách mua sắm");
      return deleteData<void>(
        `${apiEndpoint.shoppingList.items(listId)}/${encodeURIComponent(itemId)}`,
      );
    },
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ["shoppingListItems", { listId }] }),
        queryClient.invalidateQueries({ queryKey: ["shoppingLists"] }),
      ]);
    },
  });
}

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
