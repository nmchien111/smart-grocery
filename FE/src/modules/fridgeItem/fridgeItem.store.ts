import type { MutateOptions } from "@tanstack/react-query";
import { createBaseStore } from "@/shared/base/createBaseStore";
import { postData, putData } from "@/shared/api/apiClient";
import { apiEndpoint } from "@/shared/constants/apiEndpoint";
import { ConsumeFridgeItemPayload, FridgeItem, FridgeItemQuery } from "./fridgeItem.model";

type ConsumeFn = (
  payload: ConsumeFridgeItemPayload,
  options?: MutateOptions<unknown, unknown, ConsumeFridgeItemPayload, unknown>,
) => void;

export const useFridgeItemStore = createBaseStore<
  FridgeItem,
  FridgeItemQuery,
  {
    consume: ConsumeFn;
    consumeLoading?: boolean;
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

      await queryClient.invalidateQueries({ queryKey: ["fridgeItems"] });
      return res;
    },
  }),
});
