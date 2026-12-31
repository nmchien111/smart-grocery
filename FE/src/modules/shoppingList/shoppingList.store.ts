import { createBaseStore } from "@/shared/base/createBaseStore";
import {
  ShoppingList,
  ShoppingListQuery,
  ShoppingListItem,
  ShoppingListItemQuery,
} from "./shoppingList.model";
import { apiEndpoint } from "@/shared/constants/apiEndpoint";
import { postData } from "@/shared/api/apiClient";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { INVENTORY_TRANSACTION_QUERY_KEY } from "@/modules/inventoryTransaction/inventoryTransaction.store";

type CompleteShoppingListPayload = {
  confirmUnpurchased: boolean;
  confirmedZeroPriceItemIds?: string[];
  items: {
    itemId: string;
    batches: {
      quantity: number;
      price: number;
      location: "FRIDGE" | "FREEZER" | "PANTRY";
      expiryDate: string;
    }[];
  }[];
};

export function useCompleteShoppingList(listId: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (payload: CompleteShoppingListPayload) =>
      postData(`${apiEndpoint.shoppingList.base}/${encodeURIComponent(listId)}/complete`, payload),
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ["shoppingLists"] }),
        queryClient.invalidateQueries({ queryKey: ["shoppingListItems", { listId }] }),
        queryClient.invalidateQueries({ queryKey: ["fridgeItems"] }),
        queryClient.invalidateQueries({ queryKey: INVENTORY_TRANSACTION_QUERY_KEY }),
        queryClient.invalidateQueries({ queryKey: ["shoppingListCompletion"] }),
      ]);
    },
  });
}

export const useShoppingListStore = createBaseStore<ShoppingList, ShoppingListQuery>({
  key: "shoppingLists",
  apiUrl: apiEndpoint.shoppingList.base,
  permissionModule: "shoppingList",
});

export const useShoppingListItemStore = createBaseStore<ShoppingListItem, ShoppingListItemQuery>({
  key: "shoppingListItems",
  apiUrl: apiEndpoint.shoppingList.item,
  permissionModule: "shoppingList",
});
