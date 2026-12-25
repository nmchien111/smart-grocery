import { createBaseStore } from "@/shared/base/createBaseStore";
import { ShoppingList, ShoppingListQuery } from "./shoppingList.model";
import { apiEndpoint } from "@/shared/constants/apiEndpoint";

export const useShoppingListStore = createBaseStore<ShoppingList, ShoppingListQuery>({
  key: "shoppingLists",
  apiUrl: apiEndpoint.shoppingList.base,
  permissionModule: "shoppingList",
});
