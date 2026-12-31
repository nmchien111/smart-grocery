import { createBaseStore } from "@/shared/base/createBaseStore";
import { getData } from "@/shared/api/apiClient";
import { apiEndpoint } from "@/shared/constants/apiEndpoint";
import { useGlobalData } from "@/shared/hooks/useGlobalData";
import { checkPermission } from "@/shared/utils/permission.util";
import type { InventoryTransaction, InventoryTransactionQuery } from "./inventoryTransaction.model";

export const INVENTORY_TRANSACTION_QUERY_KEY = ["inventoryTransactions"] as const;

export interface UseInventoryTransactionParams extends InventoryTransactionQuery {
  householdId?: string;
  enabled?: boolean;
}

interface ScopedInventoryTransactionQuery extends InventoryTransactionQuery {
  householdId?: string;
  userId?: string;
  isLocked: boolean;
}

const useBaseInventoryTransactionStore = createBaseStore<
  InventoryTransaction,
  ScopedInventoryTransactionQuery
>({
  key: INVENTORY_TRANSACTION_QUERY_KEY[0],
  apiUrl: apiEndpoint.inventoryTransaction.base,
  permissionModule: "inventoryTransaction",
  notifyQueryErrors: false,
  retryQuery: (failureCount, error) => {
    const status = error && typeof error === "object" && "statusCode" in error ? error.statusCode : undefined;
    return status !== 401 && status !== 403 && status !== 503 && failureCount < 3;
  },
  queryFn: async (params) => {
    if (!params?.userId || !params.householdId || params.isLocked) {
      throw new Error("Không đủ thông tin hoặc quyền xem lịch sử biến động kho");
    }
    const response = await getData<InventoryTransaction[]>(apiEndpoint.inventoryTransaction.base, {
      page: params.page,
      size: params.size,
      fromDate: params.fromDate,
      toDate: params.toDate,
    });
    if (!Array.isArray(response.data) || !response.pagination) {
      throw new Error("Dữ liệu lịch sử biến động kho không hợp lệ");
    }
    return response;
  },
});

export function useInventoryTransactionStore({
  householdId,
  page,
  size,
  fromDate,
  toDate,
  enabled = true,
}: UseInventoryTransactionParams) {
  const { info, permissions } = useGlobalData();
  const canRead = checkPermission(permissions, "inventoryTransaction", "read");
  return useBaseInventoryTransactionStore({
    householdId,
    userId: info?.id,
    page,
    size,
    fromDate,
    toDate,
    isLocked: !enabled || !info?.id || !householdId || !canRead,
  }).query;
}
