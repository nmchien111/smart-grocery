import { useState, useEffect } from "react";
import { useQuery, useMutation, useQueryClient, type UseQueryResult } from "@tanstack/react-query";
import { formatPayload } from "@/shared/utils/common.util";
import {
  ApiRequestQuery,
  ApiResponse,
  BaseError,
  BaseFailurePayload,
  MenuProps,
  PaginationProps,
  PayloadWithSubId,
  SummaryData,
} from "@/shared/interfaces/api";
import { deleteData, getData, postData, putData } from "../api/apiClient";
import { Entity } from "./entity";
import { useErrorState } from "../hooks/useErrorState";
import { Module, Permission } from "../constants/permission";
import { useGlobalData } from "../hooks/useGlobalData";
import { checkPermission } from "../utils/permission.util";

export type BaseStoreReturn<T> = {
  query: UseQueryResult<ApiResponse<T[]>, unknown>;
  isSuccess: boolean;
  data: T[];
  pagination?: PaginationProps;
  summary?: SummaryData | null;
  errors: BaseError[];
  menu: MenuProps[];
  loading: boolean;

  fetching: boolean;
  creating: boolean;
  updating: boolean;
  deleting: boolean;

  getById?: (payload: string | PayloadWithSubId, opts?: { onSuccess?: () => void }) => void;
  create?: (data: Partial<T>, opts?: { onSuccess?: () => void }) => void;
  update?: (data: Partial<T>, opts?: { onSuccess?: () => void }) => void;
  remove?: (payload: string | PayloadWithSubId, opts?: { onSuccess?: () => void }) => void;

  newItem: T | null;
  deletedId: string | null;
  dataById: T | null;
};

interface EntityMessage {
  ADD: string;
  UPDATE: string;
  DELETE: string;
}

export function createBaseStore<
  T extends Pick<Entity, "id">,
  TQuery extends ApiRequestQuery,
  TExtra extends Record<string, any> = {},
>(config: {
  key: string;
  apiUrl: string;
  permissionModule?: Module;
  messages?: EntityMessage;
  queryFn?: (params?: TQuery) => Promise<ApiResponse<T[]>>;
  retryQuery?: (failureCount: number, error: unknown) => boolean;
  notifyQueryErrors?: boolean;

  extend?: (ctx: {
    queryClient: ReturnType<typeof useQueryClient>;
    can: (permission: Permission) => boolean;
  }) => TExtra;
}): (params?: TQuery, onSuccess?: () => void) => BaseStoreReturn<T> & TExtra {
  return function useBaseStore(
    params?: TQuery,
    onSuccess?: () => void,
  ): BaseStoreReturn<T> & TExtra {
    const queryClient = useQueryClient();
    const { permissions } = useGlobalData();

    const can = config.permissionModule
      ? (permission: Permission) =>
          checkPermission(permissions, config.permissionModule!, permission)
      : () => true;

    // ===== temporary states =====
    const [newItem, setNewItem] = useState<T | null>(null);
    const [deletedId, setDeletedId] = useState<string | null>(null);
    const [dataById, setDataById] = useState<T | null>(null);
    const { notify, errors, onError } = useErrorState();

    const query = useQuery<ApiResponse<T[]>, unknown>({
      queryKey: [config.key, params],
      queryFn: async () => {
        if (config.queryFn) {
          if (!can("read") || params?.isLocked) {
            throw new Error("Không đủ thông tin hoặc quyền tải dữ liệu");
          }
          return config.queryFn(params);
        }
        let finalParams = formatPayload(params);
        return await getData<T[]>(config.apiUrl, finalParams);
      },
      enabled: can("read") && (!params || !params.isLocked),
      ...(config.retryQuery ? { retry: config.retryQuery } : {}),
    });

    // ===== CREATE =====
    const createMutation = useMutation<ApiResponse<T>, BaseFailurePayload, Partial<T>>({
      mutationFn: async (data: Partial<T>) => await postData(config.apiUrl, data),
    });
    const create = can("create")
      ? (data: Partial<T>, opts?: { onSuccess?: () => void }) => {
          createMutation.mutate(data, {
            onSuccess: (res) => {
              setNewItem(res.data || null);
              queryClient.invalidateQueries({
                queryKey: [config.key],
              });
              opts?.onSuccess?.();
              onSuccess?.();
              notify("success", config.messages?.ADD || "Thêm mới thành công");
            },
            onError,
          });
        }
      : undefined;

    // ===== UPDATE =====
    const updateMutation = useMutation<ApiResponse<T>, BaseFailurePayload, Partial<T>>({
      mutationFn: async (data: Partial<T>) => await putData(`${config.apiUrl}/${data.id}`, data),
    });
    const update = can("update")
      ? (data: Partial<T>, opts?: { onSuccess?: () => void }) => {
          updateMutation.mutate(data, {
            onSuccess: () => {
              queryClient.invalidateQueries({
                queryKey: [config.key],
              });
              opts?.onSuccess?.();
              onSuccess?.();
              notify("success", config.messages?.UPDATE || "Cập nhật thành công");
            },
            onError,
          });
        }
      : undefined;

    // ===== DELETE =====
    const deleteMutation = useMutation<ApiResponse, BaseFailurePayload, string | PayloadWithSubId>({
      mutationFn: async (payload: string | PayloadWithSubId) => {
        let id: string;
        let data = payload;

        if (typeof payload === "object") {
          id = payload.id;
        } else {
          id = payload;
        }

        return await deleteData(`${config.apiUrl}/${id}`, data);
      },
    });
    const remove = can("delete")
      ? (payload: string | PayloadWithSubId, opts?: { onSuccess?: () => void }) => {
          deleteMutation.mutate(payload, {
            onSuccess: () => {
              setDeletedId(typeof payload === "string" ? payload : payload.id);
              queryClient.invalidateQueries({
                queryKey: [config.key],
              });
              opts?.onSuccess?.();
              onSuccess?.();
              notify("success", config.messages?.DELETE || "Xóa thành công");
            },
            onError,
          });
        }
      : undefined;

    // ===== GET BY ID =====
    const getByIdMutation = useMutation<
      ApiResponse<T>,
      BaseFailurePayload,
      string | PayloadWithSubId
    >({
      mutationFn: async (payload: string | PayloadWithSubId) => {
        let id: string;
        if (typeof payload === "object") {
          id = payload.id;
        } else {
          id = payload;
        }

        return await getData(`${config.apiUrl}/${id}`);
      },
    });
    const getById = can("read")
      ? (payload: string | PayloadWithSubId, opts?: { onSuccess?: () => void }) => {
          getByIdMutation.mutate(payload, {
            onSuccess: (res) => {
              setDataById(res.data || null);
              opts?.onSuccess?.();
            },
            onError,
          });
        }
      : undefined;

    // Handle error for query
    useEffect(() => {
      if (!query.error || config.notifyQueryErrors === false) return;

      onError(query.error);
    }, [query.error]);

    // ===== auto-reset temporary states =====
    useEffect(() => {
      if (newItem) setNewItem(null);
    }, [newItem]);

    useEffect(() => {
      if (deletedId) setDeletedId(null);
    }, [deletedId]);

    useEffect(() => {
      if (dataById) setDataById(null);
    }, [dataById]);

    const rawExtra =
      config.extend?.({
        queryClient,
        can,
      }) || {};

    const extra = wrapMutations(rawExtra) as TExtra;

    function wrapMutations(obj: Record<string, any>) {
      const result: Record<string, any> = {};

      Object.entries(obj).forEach(([key, fn]) => {
        if (typeof fn !== "function") {
          result[key] = fn;
          return;
        }

        const mutation = useMutation({
          mutationFn: fn,
          onSuccess: () => {
            onSuccess?.();
            // 👉 auto success message
            notify("success", "Thành công");
          },
          onError,
        });

        result[key] = mutation.mutate;
        result[`${key}Loading`] = mutation.isPending;
      });

      return result;
    }

    return {
      query,
      isSuccess: query.isSuccess,
      data: query.data?.data || [],
      pagination: query.data?.pagination,
      summary: query.data?.summary,
      errors,
      // filterItems: query.data?.filterItems,
      menu: query.data?.menu || [],
      loading: query.isLoading,

      fetching: getByIdMutation.isPending,
      creating: createMutation.isPending,
      updating: updateMutation.isPending,
      deleting: deleteMutation.isPending,

      // actions
      getById,
      create,
      update,
      remove,

      // temporary states
      newItem,
      deletedId,
      dataById,

      ...(extra || {}),
    };
  };
}
