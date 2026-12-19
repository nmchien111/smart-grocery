import { useQueryClient, useMutation } from "@tanstack/react-query";
import { createBaseStore } from "@/shared/base/createBaseStore";
import {
  CreateHouseholdRequest,
  Household,
  HouseholdQuery,
  UpdateHouseholdRequest,
} from "./household.model";
import { getData, postData, putData } from "@/shared/api/apiClient";
import { apiEndpoint } from "@/shared/constants/apiEndpoint";
import { useErrorState } from "@/shared/hooks/useErrorState";

const baseUrl = apiEndpoint.household?.base ?? "/household";

const useBaseHouseholdCrud = createBaseStore<Household, HouseholdQuery>({
  key: "household",
  apiUrl: baseUrl,
  permissionModule: "household",
  messages: {
    ADD: "Tạo gia đình thành công",
    UPDATE: "Cập nhật gia đình thành công",
    DELETE: "Xóa gia đình thành công",
  },
});

export const useHouseholdStore = (selectedId?: string, page = 1) => {
  const queryClient = useQueryClient();
  const { errors, notify, onError } = useErrorState();
  const base = useBaseHouseholdCrud({ page, size: 20 });

  const createMutation = useMutation({
    mutationFn: (payload: CreateHouseholdRequest) => postData<Household>(baseUrl, payload),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ["household"] });
      notify("success", "Tạo gia đình thành công");
    },
    onError,
  });

  const updateMutation = useMutation({
    mutationFn: (payload: UpdateHouseholdRequest & { id: string }) =>
      putData<Household>(`${baseUrl}/${payload.id}`, payload),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ["household"] });
      notify("success", "Cập nhật gia đình thành công");
    },
    onError,
  });

  const currentHousehold: Household | null =
    base.data?.find((item) => item.id === selectedId) ??
    base.data?.[0] ?? (base.dataById as Household | null) ?? null;

  return {
    household: currentHousehold,
    households: base.data,
    pagination: base.pagination,
    loading: base.loading,
    isError: base.errors.length > 0,
    errors: errors.length > 0 ? errors : base.errors,

    creating: createMutation.isPending,
    updating: updateMutation.isPending,

    createHousehold: createMutation.mutate,
    createHouseholdAsync: createMutation.mutateAsync,
    updateHousehold: updateMutation.mutate,
    updateHouseholdAsync: updateMutation.mutateAsync,
    refetch: () => queryClient.invalidateQueries({ queryKey: ["household"] }),
    getCurrentById: () => getData<Household>(`${baseUrl}/current`),
  };
};
