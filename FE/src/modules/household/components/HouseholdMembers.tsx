import React, { useState } from "react";
import { Alert, App, Button, Card } from "antd";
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
import { HouseholdMemberTable } from "./HouseholdMemberTable";

interface HouseholdMembersProps {
  householdId: string;
  userId: string;
  canTransferOwnership: boolean;
  transferringOwnership: boolean;
  onTransferOwnership: (memberId: string) => Promise<unknown>;
}

export const HouseholdMembers: React.FC<HouseholdMembersProps> = ({
  householdId,
  userId,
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

  const handleTransferOwnership = async () => {
    if (!selectedMember || !canTransferOwnership || selectedMember.role !== HouseholdMemberRoleEnum.MEMBER) return;
    try {
      await onTransferOwnership(selectedMember.id);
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
      <Card
        title="Thành viên gia đình"
        className="rounded-2xl border-slate-200 dark:border-slate-800 dark:bg-slate-900"
      >
        {canTransferOwnership && pendingRequests.isError && (
          <Alert
            type="error"
            showIcon
            className="mb-3"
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
        ) : (
          <HouseholdMemberTable
            members={data}
            loading={isLoading}
            pendingRequests={requests}
            onSelectMember={setSelectedMember}
          />
        )}
      </Card>
      <HouseholdMemberDetailModal
        member={selectedMember}
        open={!!selectedMember && !isError}
        onClose={() => {
          if (!transferringOwnership && !decidingRequest) setSelectedMember(null);
        }}
        canTransferOwnership={canTransferOwnership}
        transferringOwnership={transferringOwnership}
        onTransferOwnership={handleTransferOwnership}
        pendingRequest={selectedRequest}
        requestsUnavailable={canTransferOwnership && (pendingRequests.isLoading || pendingRequests.isError)}
        decidingRequest={decidingRequest}
        onDecideRequest={handleDecideRequest}
      />
    </>
  );
};
