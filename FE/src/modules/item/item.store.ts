import { createBaseStore } from "@/shared/base/createBaseStore";
import { Item, ItemQuery } from "./item.model";
import { apiEndpoint } from "@/shared/constants/apiEndpoint";

export const useItemStore = createBaseStore<Item, ItemQuery>({
  key: "items",
  apiUrl: apiEndpoint.item.base,
  permissionModule: "item",
});
