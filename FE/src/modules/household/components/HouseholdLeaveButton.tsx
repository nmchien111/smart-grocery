import { Alert, App, Button, Popconfirm } from "antd";
import {
  Household,
  HouseholdLeaveRequestStatusEnum,
  HouseholdMemberRoleEnum,
} from "../household.model";
import { useCreateHouseholdLeaveRequest, useMyHouseholdLeaveRequest } from "../household.store";

interface HouseholdLeaveButtonProps {
  household: Household;
  userId: string;
}

export const HouseholdLeaveButton: React.FC<HouseholdLeaveButtonProps> = ({ household, userId }) => {
  const isOwner = household.currentMemberRole === HouseholdMemberRoleEnum.OWNER;
  const isMember = household.currentMemberRole === HouseholdMemberRoleEnum.MEMBER;
  const { data: request, isLoading, isError, refetch } = useMyHouseholdLeaveRequest(
    household.id,
    userId,
    isMember,
  );
  const { mutateAsync, isPending } = useCreateHouseholdLeaveRequest(userId);
  const { message, modal } = App.useApp();

  if (!isOwner && !isMember) return null;

  const handleLeave = async () => {
    try {
      await mutateAsync(household.id);
      message.success("Đã gửi yêu cầu rời gia đình, vui lòng chờ chủ hộ duyệt.");
    } catch (error) {
      const description =
        typeof error === "object" && error !== null && "message" in error &&
        typeof error.message === "string" && error.message
          ? error.message
          : "Không thể gửi yêu cầu rời gia đình. Vui lòng thử lại.";
      message.error(description);
      void refetch();
    }
  };

  if (isOwner) {
    return (
      <Button
        danger
        onClick={() =>
          modal.info({
            title: "Chuyển quyền chủ hộ trước khi rời",
            content: "Hãy chọn một thành viên trong danh sách để chuyển quyền chủ hộ.",
            okText: "Đã hiểu",
          })
        }
      >
        Rời gia đình
      </Button>
    );
  }

  return (
    <>
      <Popconfirm
        title="Gửi yêu cầu rời gia đình?"
        description="Yêu cầu cần được chủ hộ phê duyệt."
        okText="Gửi yêu cầu"
        cancelText="Hủy"
        onConfirm={handleLeave}
        disabled={isLoading || isError || isPending || request?.status === HouseholdLeaveRequestStatusEnum.PENDING}
      >
        <Button
          danger
          loading={isPending || isLoading}
          disabled={isError || request?.status === HouseholdLeaveRequestStatusEnum.PENDING}
        >
          {request?.status === HouseholdLeaveRequestStatusEnum.PENDING
            ? "Đang chờ duyệt rời gia đình"
            : "Rời gia đình"}
        </Button>
      </Popconfirm>
      {isError && (
        <Alert
          type="error"
          showIcon
          message="Không thể tải trạng thái yêu cầu rời gia đình"
          action={<Button size="small" onClick={() => void refetch()}>Thử lại</Button>}
        />
      )}
    </>
  );
};
