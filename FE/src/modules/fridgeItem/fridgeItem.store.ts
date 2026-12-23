import { createBaseStore } from "@/shared/base/createBaseStore";
import { FridgeItem, FridgeItemQuery } from "./fridgeItem.model";
import { apiEndpoint } from "@/shared/constants/apiEndpoint";

export const useFridgeItemStore = createBaseStore<FridgeItem, FridgeItemQuery>({
  key: "fridgeItems",
  apiUrl: apiEndpoint.fridgeItem.base,
  permissionModule: "fridgeItem",
});
