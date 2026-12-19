import { createBaseStore } from "@/shared/base/createBaseStore";
import { ItemVariant, ItemVariantQuery } from "./itemVariant.model";
import { apiEndpoint } from "@/shared/constants/apiEndpoint";

export const useItemVariantStore = createBaseStore<ItemVariant, ItemVariantQuery>({
  key: "itemVariants",
  apiUrl: apiEndpoint.item.variant,
  permissionModule: "item",
});
