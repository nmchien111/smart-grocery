import type { MutateOptions } from "@tanstack/react-query";
import { createBaseStore } from "@/shared/base/createBaseStore";
import { postData, putData } from "@/shared/api/apiClient";
import { apiEndpoint } from "@/shared/constants/apiEndpoint";
import { INVENTORY_TRANSACTION_QUERY_KEY } from "@/modules/inventoryTransaction/inventoryTransaction.store";
import {
  ConsumeFridgeItemPayload,
  FridgeItem,
  FridgeItemQuery,
  WasteFridgeItemPayload,
} from "./fridgeItem.model";

type ConsumeFn = (
  payload: ConsumeFridgeItemPayload,
  options?: MutateOptions<unknown, unknown, ConsumeFridgeItemPayload, unknown>,
) => void;

type WasteFn = (
  payload: WasteFridgeItemPayload,
  options?: MutateOptions<unknown, unknown, WasteFridgeItemPayload, unknown>,
) => void;

export const useFridgeItemStore = createBaseStore<
  FridgeItem,
  FridgeItemQuery,
  {
    consume: ConsumeFn;
    consumeLoading?: boolean;
    waste: WasteFn;
    wasteLoading?: boolean;
  }
>({
  key: "fridgeItems",
  apiUrl: apiEndpoint.fridgeItem.base,
  permissionModule: "fridgeItem",
  extend: ({ queryClient, can }) => ({
    consume: async ({ id, quantity }: ConsumeFridgeItemPayload) => {
      if (!can("update")) {
        throw new Error("Bạn không có quyền cập nhật kho.");
      }

      const res = await putData(apiEndpoint.fridgeItem.consumeById(id), {
        quantity,
      });

      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ["fridgeItems"] }),
        queryClient.invalidateQueries({ queryKey: INVENTORY_TRANSACTION_QUERY_KEY }),
      ]);
      return res;
    },
    waste: async ({ id, quantity, reason, note }: WasteFridgeItemPayload) => {
      if (!can("update")) {
        throw new Error("Bạn không có quyền cập nhật kho.");
      }

      const res = await postData(apiEndpoint.fridgeItem.wasteById(id), {
        quantity,
        reason,
        ...(note ? { note } : {}),
      });
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ["fridgeItems"] }),
        queryClient.invalidateQueries({ queryKey: INVENTORY_TRANSACTION_QUERY_KEY }),
      ]);
      return res;
    },
  }),
});
