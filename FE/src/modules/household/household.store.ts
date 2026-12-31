import { useQueryClient, useMutation, useQuery } from "@tanstack/react-query";
import { useCallback, useEffect, useRef } from "react";
import { createBaseStore } from "@/shared/base/createBaseStore";
import {
  CreateHouseholdRequest,
  Household,
  HouseholdMember,
  HouseholdQuery,
  UpdateHouseholdRequest,
  InviteCodeResponse,
  JoinHouseholdResponse,
  HouseholdLeaveRequest,
  HouseholdLeaveDecision,
  PendingHouseholdLeaveRequest,
} from "./household.model";
import { getData, postData, putData, patchData, deleteData } from "@/shared/api/apiClient";
import { apiEndpoint } from "@/shared/constants/apiEndpoint";
import { useErrorState } from "@/shared/hooks/useErrorState";
import { useGlobalData } from "@/shared/hooks/useGlobalData";
import type { UserInfo } from "@/shared/interfaces/auth";

const baseUrl = apiEndpoint.household?.base ?? "/household";

export const useHouseholdMembers = (householdId: string, userId: string, enabled = true) =>
  useQuery({
    queryKey: ["household", "members", householdId, userId],
    enabled: Boolean(householdId && userId && enabled),
    refetchInterval: 30_000,
    queryFn: async () => {
      const response = await getData<HouseholdMember[]>(apiEndpoint.household.members(householdId));
      if (!Array.isArray(response.data)) throw new Error("Không thể tải danh sách thành viên");
      return response.data;
    },
  });

export const useMyHouseholdLeaveRequest = (
  householdId: string,
  userId: string,
  enabled: boolean,
) =>
  useQuery({
    queryKey: ["household", "leave", "mine", householdId, userId],
    enabled: Boolean(householdId && userId && enabled),
    refetchInterval: 30_000,
    queryFn: async () => {
      const response = await getData<HouseholdLeaveRequest | null>(
        apiEndpoint.household.myLeaveRequest(householdId),
      );
      if (response.data === undefined) throw new Error("Không thể tải yêu cầu rời gia đình");
      return response.data;
    },
  });

export const usePendingHouseholdLeaveRequests = (
  householdId: string,
  userId: string,
  enabled: boolean,
) =>
  useQuery({
    queryKey: ["household", "leave", "pending", householdId, userId],
    enabled: Boolean(householdId && userId && enabled),
    refetchInterval: 30_000,
    queryFn: async () => {
      const response = await getData<PendingHouseholdLeaveRequest[]>(
        apiEndpoint.household.leaveRequests(householdId),
      );
      if (!Array.isArray(response.data)) throw new Error("Không thể tải yêu cầu rời gia đình");
      return response.data;
    },
  });

export const useCreateHouseholdLeaveRequest = (userId: string) => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (householdId: string) => {
      const response = await postData<HouseholdLeaveRequest>(
        apiEndpoint.household.leaveRequests(householdId),
        {},
      );
      if (!response.data) throw new Error("Không thể xác nhận yêu cầu rời gia đình");
      return response.data;
    },
    onSuccess: (request, householdId) => {
      queryClient.setQueryData(["household", "leave", "mine", householdId, userId], request);
      void queryClient.invalidateQueries({ queryKey: ["household", "leave", "pending", householdId] });
    },
  });
};

export const useDecideHouseholdLeaveRequest = (householdId: string) => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ requestId, decision }: { requestId: string; decision: HouseholdLeaveDecision }) => {
      const response = await patchData<HouseholdLeaveRequest>(
        apiEndpoint.household.leaveRequest(householdId, requestId),
        { decision },
      );
      if (!response.data) throw new Error("Không thể xác nhận kết quả xử lý yêu cầu");
      return response.data;
    },
    onSuccess: async (_request, { requestId }) => {
      queryClient.setQueriesData<PendingHouseholdLeaveRequest[]>(
        { queryKey: ["household", "leave", "pending", householdId] },
        (requests) => requests?.filter((request) => request.id !== requestId),
      );
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ["household", "leave", "pending", householdId] }),
        queryClient.invalidateQueries({ queryKey: ["household", "members", householdId] }),
        queryClient.invalidateQueries({ queryKey: ["household", "current"] }),
      ]);
    },
  });
};

const inviteQueryKey = (householdId: string, userId: string) =>
  ["household", "invite", householdId, userId];

export const useHouseholdInvite = (householdId: string, userId: string, enabled: boolean) => {
  const queryClient = useQueryClient();
  const queryKey = inviteQueryKey(householdId, userId);

  const query = useQuery({
    queryKey,
    enabled: Boolean(householdId && userId && enabled),
    queryFn: async () => {
      const response = await getData<InviteCodeResponse | null>(
        apiEndpoint.household.inviteCode(householdId),
      );
      if (response.data === undefined) throw new Error("Không thể tải mã mời");
      return response.data;
    },
  });

  const createInvite = useMutation({
    mutationFn: async () => {
      // A slower in-flight read must not overwrite the new code.
      await queryClient.cancelQueries({ queryKey });
      const response = await postData<InviteCodeResponse>(
        apiEndpoint.household.inviteCode(householdId),
        {},
      );
      if (!response.data?.inviteCode || !response.data.inviteExpiresAt) {
        throw new Error("Máy chủ không trả về mã mời hợp lệ");
      }
      return response.data;
    },
    onSuccess: (invite) => queryClient.setQueryData(queryKey, invite),
  });

  const revokeInvite = useMutation({
    mutationFn: async () => {
      await queryClient.cancelQueries({ queryKey });
      await deleteData<void>(apiEndpoint.household.inviteCode(householdId));
    },
    onSuccess: () => queryClient.setQueryData(queryKey, null),
  });

  return {
    invite: query.data ?? null,
    loadingInvite: query.isLoading,
    inviteLoadError: query.error,
    createInviteAsync: createInvite.mutateAsync,
    creatingInvite: createInvite.isPending,
    revokeInviteAsync: revokeInvite.mutateAsync,
    revokingInvite: revokeInvite.isPending,
  };
};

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

export const useHouseholdStore = (selectedId?: string, page = 1, syncRemoteChanges = false) => {
  const queryClient = useQueryClient();
  const { errors, notify, onError } = useErrorState();
  const { info, handleSetInfo } = useGlobalData();
  const previousContext = useRef<string | null>(null);
  const base = useBaseHouseholdCrud({ page, size: 20 });

  const currentQuery = useQuery({
    queryKey: ["household", "current", info?.id],
    enabled: !!info?.id,
    refetchInterval: syncRemoteChanges ? 30_000 : false,
    queryFn: async () => {
      const response = await getData<Household | null>(apiEndpoint.household.current);
      if (response.data === undefined) throw new Error("Không thể tải thông tin gia đình");
      return response.data;
    },
  });

  const refresh = () => queryClient.invalidateQueries({ queryKey: ["household"] });

  const refreshProfile = useCallback(async () => {
    try {
      const response = await getData<UserInfo>(apiEndpoint.auth.info);
      if (!response.data) throw new Error("Không thể tải thông tin tài khoản");
      handleSetInfo(response.data);
    } catch {
      notify("error", "Không thể cập nhật quyền tài khoản. Vui lòng tải lại trang.");
    }
  }, [handleSetInfo, notify]);

  useEffect(() => {
    if (!syncRemoteChanges || !info?.id || !currentQuery.isSuccess) return;
    const household = currentQuery.data;
    const context = JSON.stringify([info.id, household?.id ?? null, household?.currentMemberRole ?? null]);
    if (previousContext.current === context) return;
    const hadPreviousContext = previousContext.current !== null;
    previousContext.current = context;
    void refreshProfile();
    if (hadPreviousContext) {
      void queryClient.invalidateQueries({ queryKey: ["shoppingLists"] });
      void queryClient.invalidateQueries({ queryKey: ["shoppingListItems"] });
      void queryClient.invalidateQueries({ queryKey: ["fridgeItems"] });
    }
  }, [syncRemoteChanges, info?.id, currentQuery.data, currentQuery.isSuccess, queryClient, refreshProfile]);

  const createMutation = useMutation({
    mutationFn: (payload: CreateHouseholdRequest) => postData<Household>(baseUrl, payload),
    onSuccess: async () => {
      await Promise.all([refresh(), refreshProfile()]);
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

  const joinHousehold = useMutation({
    mutationFn: (inviteCode: string) =>
      postData<JoinHouseholdResponse>(apiEndpoint.household.join, { inviteCode }),
    onSuccess: async () => {
      await Promise.all([refresh(), refreshProfile()]);
      notify("success", "Tham gia gia đình thành công");
    },
    onError,
  });

  const transferOwnership = useMutation({
    mutationFn: ({ householdId, memberId }: { householdId: string; memberId: string }) =>
      postData<void>(apiEndpoint.household.transferOwnership(householdId), { memberId }),
    onSuccess: async () => {
      await Promise.all([refresh(), refreshProfile()]);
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
    joinHouseholdAsync: joinHousehold.mutateAsync,
    joiningHousehold: joinHousehold.isPending,
    resetJoin: joinHousehold.reset,
    transferOwnershipAsync: transferOwnership.mutateAsync,
    transferringOwnership: transferOwnership.isPending,
    refetch: refresh,
  };
};
