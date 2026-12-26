import { createBaseStore } from "@/shared/base/createBaseStore";
import {
  ShoppingList,
  ShoppingListQuery,
  ShoppingListItem,
  ShoppingListItemQuery,
} from "./shoppingList.model";
import { apiEndpoint } from "@/shared/constants/apiEndpoint";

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
