import { useQueryClient, useMutation, useQuery } from "@tanstack/react-query";
import { createBaseStore } from "@/shared/base/createBaseStore";
import {
  CreateHouseholdRequest,
  Household,
  HouseholdMember,
  HouseholdQuery,
  UpdateHouseholdRequest,
  InviteCodeResponse,
  JoinHouseholdResponse,
} from "./household.model";
import { getData, postData, putData, deleteData } from "@/shared/api/apiClient";
import { apiEndpoint } from "@/shared/constants/apiEndpoint";
import { useErrorState } from "@/shared/hooks/useErrorState";
import { useGlobalData } from "@/shared/hooks/useGlobalData";

const baseUrl = apiEndpoint.household?.base ?? "/household";

export const useHouseholdMembers = (householdId: string, userId: string) =>
  useQuery({
    queryKey: ["household", "members", householdId, userId],
    queryFn: async () => {
      const response = await getData<HouseholdMember[]>(apiEndpoint.household.members(householdId));
      if (!Array.isArray(response.data)) throw new Error("Không thể tải danh sách thành viên");
      return response.data;
    },
  });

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
  const { info } = useGlobalData();
  const base = useBaseHouseholdCrud({ page, size: 20 });

  const currentQuery = useQuery({
    queryKey: ["household", "current", info?.id],
    enabled: !!info?.id,
    queryFn: async () => {
      const response = await getData<Household | null>(apiEndpoint.household.current);
      if (response.data === undefined) throw new Error("Không thể tải thông tin gia đình");
      return response.data;
    },
  });

  const refresh = () => queryClient.invalidateQueries({ queryKey: ["household"] });

  const createMutation = useMutation({
    mutationFn: (payload: CreateHouseholdRequest) => postData<Household>(baseUrl, payload),
    onSuccess: async () => {
      await refresh();
      notify("success", "Tạo gia đình thành công");
    },
    onError,
  });

  const updateMutation = useMutation({
    mutationFn: (payload: UpdateHouseholdRequest & { id: string }) =>
      putData<Household>(`${baseUrl}/${encodeURIComponent(payload.id)}`, payload),
    onSuccess: async () => {
      await refresh();
      notify("success", "Cập nhật gia đình thành công");
    },
    onError,
  });

  const createInvite = useMutation({
    mutationFn: (id: string) =>
      postData<InviteCodeResponse>(apiEndpoint.household.inviteCode(id), {}),
  });

  const revokeInvite = useMutation({
    mutationFn: (id: string) => deleteData<void>(apiEndpoint.household.inviteCode(id)),
  });

  const joinHousehold = useMutation({
    mutationFn: (inviteCode: string) =>
      postData<JoinHouseholdResponse>(apiEndpoint.household.join, { inviteCode }),
    onSuccess: async () => {
      await refresh();
      notify("success", "Tham gia gia đình thành công");
    },
  });

  const household = base.data.find((item) => item.id === selectedId) ?? base.data[0] ?? null;

  return {
    household,
    ownHousehold: currentQuery.data ?? null,
    households: base.data,
    pagination: base.pagination,
    loading: !info?.id || currentQuery.isLoading,
    ownError: currentQuery.error,
    listLoading: base.loading,
    isError: currentQuery.isError || base.errors.length > 0,
    errors: errors.length > 0 ? errors : base.errors,
    creating: createMutation.isPending,
    updating: updateMutation.isPending,
    createHouseholdAsync: createMutation.mutateAsync,
    updateHouseholdAsync: updateMutation.mutateAsync,
    createInviteAsync: createInvite.mutateAsync,
    creatingInvite: createInvite.isPending,
    resetInvite: createInvite.reset,
    revokeInviteAsync: revokeInvite.mutateAsync,
    revokingInvite: revokeInvite.isPending,
    joinHouseholdAsync: joinHousehold.mutateAsync,
    joiningHousehold: joinHousehold.isPending,
    resetJoin: joinHousehold.reset,
    refetch: refresh,
  };
};
