import React, { useState } from "react";
import { Alert, App, Button, Empty, Popconfirm, Skeleton, Tag } from "antd";
import { Icon } from "@iconify/react";
import {
  HouseholdLeaveDecision,
  HouseholdLeaveRequestStatusEnum,
  HouseholdMember,
  HouseholdMemberRoleEnum,
} from "../household.model";
import {
  useDecideHouseholdLeaveRequest,
  useHouseholdMembers,
  usePendingHouseholdLeaveRequests,
} from "../household.store";
import { HouseholdMemberDetailModal } from "./DetailModal";

interface HouseholdMembersProps {
  householdId: string;
  userId: string;
  isOwnHousehold: boolean;
  canTransferOwnership: boolean;
  transferringOwnership: boolean;
  onTransferOwnership: (memberId: string) => Promise<unknown>;
}

export const HouseholdMembers: React.FC<HouseholdMembersProps> = ({
  householdId,
  userId,
  isOwnHousehold,
  canTransferOwnership,
  transferringOwnership,
  onTransferOwnership,
}) => {
  const { data, isLoading, isError, refetch } = useHouseholdMembers(householdId, userId);
  const pendingRequests = usePendingHouseholdLeaveRequests(householdId, userId, canTransferOwnership);
  const { mutateAsync: decideRequest, isPending: decidingRequest } =
    useDecideHouseholdLeaveRequest(householdId);
  const [selectedMember, setSelectedMember] = useState<HouseholdMember | null>(null);
  const { message } = App.useApp();

  const requests = canTransferOwnership && !pendingRequests.isError ? pendingRequests.data : undefined;
  const selectedRequest = requests?.find((request) => request.memberId === selectedMember?.id);
  const requestsUnavailable =
    canTransferOwnership && (pendingRequests.isLoading || pendingRequests.isError);

  const handleTransferOwnership = async (member: HouseholdMember | null = selectedMember) => {
    if (!member || !canTransferOwnership || member.role !== HouseholdMemberRoleEnum.MEMBER) return;
    try {
      await onTransferOwnership(member.id);
      setSelectedMember(null);
      message.success("Đã chuyển quyền chủ hộ");
    } catch (error) {
      const description =
        typeof error === "object" && error !== null && "message" in error &&
        typeof error.message === "string" && error.message
          ? error.message
          : "Không thể chuyển quyền chủ hộ. Vui lòng thử lại.";
      message.error(description);
    }
  };

  const handleDecideRequest = async (decision: HouseholdLeaveDecision) => {
    if (!selectedRequest || !canTransferOwnership) return;
    try {
      await decideRequest({ requestId: selectedRequest.id, decision });
      setSelectedMember(null);
      message.success(
        decision === HouseholdLeaveRequestStatusEnum.APPROVED
          ? "Đã duyệt yêu cầu rời gia đình"
          : "Đã từ chối yêu cầu rời gia đình",
      );
    } catch (error) {
      const description =
        typeof error === "object" && error !== null && "message" in error &&
        typeof error.message === "string" && error.message
          ? error.message
          : "Không thể xử lý yêu cầu rời gia đình. Vui lòng thử lại.";
      message.error(description);
      void pendingRequests.refetch();
      void refetch();
    }
  };

  return (
    <>
      <div className="space-y-2.5">
        {canTransferOwnership && pendingRequests.isError && (
          <Alert
            type="error"
            showIcon
            message="Không thể tải yêu cầu rời gia đình"
            action={<Button size="small" onClick={() => void pendingRequests.refetch()}>Thử lại</Button>}
          />
        )}
        {isError ? (
          <Alert
            type="error"
            showIcon
            message="Không thể tải danh sách thành viên"
            action={
              <Button size="small" onClick={() => refetch()}>
                Thử lại
              </Button>
            }
          />
        ) : isLoading ? (
          <Skeleton active paragraph={{ rows: 3 }} />
        ) : !data?.length ? (
          <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description="Chưa có thành viên" />
        ) : (
          <>
            <div className="text-sm font-semibold">{data.length} thành viên</div>
            {data.map((member) => {
              const isOwner = member.role === HouseholdMemberRoleEnum.OWNER;
              const isPending = requests?.some((request) => request.memberId === member.id);
              return (
                <div
                  key={member.id}
                  className="flex items-center gap-1 rounded-2xl border border-solid border-slate-200 bg-white pr-2 dark:border-slate-800 dark:bg-slate-900"
                >
                  <button
                    type="button"
                    onClick={() => setSelectedMember(member)}
                    aria-label={`Xem chi tiết ${member.name}`}
                    className="flex min-w-0 flex-1 items-center gap-3 rounded-2xl border-0 bg-transparent p-3 text-left cursor-pointer"
                  >
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300">
                      <Icon icon={isOwner ? "solar:star-linear" : "solar:user-linear"} width={20} />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm font-semibold text-slate-900 dark:text-slate-100">
                        {member.name}
                      </span>
                      <span
                        className={`block text-xs ${
                          isOwner ? "font-medium text-emerald-700 dark:text-emerald-300" : "text-slate-500"
                        }`}
                      >
                        {isOwner ? "Chủ hộ" : "Thành viên"}
                      </span>
                    </span>
                    {isPending && (
                      <Tag color="orange" className="m-0">
                        Chờ duyệt rời
                      </Tag>
                    )}
                  </button>
                  {canTransferOwnership && !isOwner && !isPending && (
                    <Popconfirm
                      title={`Chuyển quyền chủ hộ cho ${member.name}?`}
                      description="Thành viên này sẽ trở thành chủ hộ ngay lập tức."
                      okText="Chuyển quyền"
                      cancelText="Hủy"
                      onConfirm={() => handleTransferOwnership(member)}
                      disabled={transferringOwnership || decidingRequest || requestsUnavailable}
                    >
                      <Button
                        type="text"
                        shape="circle"
                        icon={<Icon icon="solar:transfer-horizontal-linear" width={20} />}
                        aria-label={`Chuyển quyền chủ hộ cho ${member.name}`}
                        title="Chuyển quyền chủ hộ"
                        disabled={transferringOwnership || decidingRequest || requestsUnavailable}
                      />
                    </Popconfirm>
                  )}
                </div>
              );
            })}
          </>
        )}
      </div>
      <HouseholdMemberDetailModal
        viewerId={userId}
        canViewDietaryProfile={isOwnHousehold}
        member={selectedMember}
        open={!!selectedMember && !isError}
        onClose={() => {
          if (!transferringOwnership && !decidingRequest) setSelectedMember(null);
        }}
        canTransferOwnership={canTransferOwnership}
        transferringOwnership={transferringOwnership}
        onTransferOwnership={() => handleTransferOwnership()}
        pendingRequest={selectedRequest}
        requestsUnavailable={requestsUnavailable}
        decidingRequest={decidingRequest}
        onDecideRequest={handleDecideRequest}
      />
    </>
  );
};
