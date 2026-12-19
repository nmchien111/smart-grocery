import { createBaseStore } from "@/shared/base/createBaseStore";
import { Store, StoreQuery } from "./store.model";
import { apiEndpoint } from "@/shared/constants/apiEndpoint";

export const useStoreStore = createBaseStore<Store, StoreQuery>({
  key: "stores",
  apiUrl: apiEndpoint.store.base,
  permissionModule: "store",
});
