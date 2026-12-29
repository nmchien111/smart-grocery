import { Alert, Button, Descriptions, Modal, Popconfirm } from "antd";
import {
  HouseholdLeaveDecision,
  HouseholdLeaveRequestStatusEnum,
  HouseholdMember,
  HouseholdMemberRoleEnum,
  PendingHouseholdLeaveRequest,
} from "../household.model";
import { MemberDietaryProfile } from "./MemberDietaryProfile";

interface HouseholdMemberDetailModalProps {
  viewerId: string;
  canViewDietaryProfile: boolean;
  member: HouseholdMember | null;
  open: boolean;
  canTransferOwnership: boolean;
  transferringOwnership: boolean;
  onClose: () => void;
  onTransferOwnership: () => Promise<void>;
  pendingRequest: PendingHouseholdLeaveRequest | undefined;
  requestsUnavailable: boolean;
  decidingRequest: boolean;
  onDecideRequest: (decision: HouseholdLeaveDecision) => Promise<void>;
}

export const HouseholdMemberDetailModal: React.FC<HouseholdMemberDetailModalProps> = ({
  viewerId,
  canViewDietaryProfile,
  member,
  open,
  canTransferOwnership,
  transferringOwnership,
  onClose,
  onTransferOwnership,
  pendingRequest,
  requestsUnavailable,
  decidingRequest,
  onDecideRequest,
}) => (
  <Modal
    title="Chi tiết thành viên"
    open={open}
    onCancel={onClose}
    closable={!transferringOwnership && !decidingRequest}
    maskClosable={!transferringOwnership && !decidingRequest}
    keyboard={!transferringOwnership && !decidingRequest}
    footer={
      <div className="flex flex-wrap justify-end gap-2">
        <Button onClick={onClose} disabled={transferringOwnership || decidingRequest}>
          Đóng
        </Button>
        {canTransferOwnership && pendingRequest && (
          <>
            <Popconfirm
              title="Từ chối yêu cầu rời gia đình?"
              okText="Từ chối"
              cancelText="Hủy"
              onConfirm={() => onDecideRequest(HouseholdLeaveRequestStatusEnum.REJECTED)}
              disabled={decidingRequest || transferringOwnership}
            >
              <Button disabled={decidingRequest || transferringOwnership}>Từ chối</Button>
            </Popconfirm>
            <Popconfirm
              title="Duyệt yêu cầu rời gia đình?"
              description="Thành viên sẽ rời gia đình sau khi duyệt."
              okText="Duyệt"
              cancelText="Hủy"
              onConfirm={() => onDecideRequest(HouseholdLeaveRequestStatusEnum.APPROVED)}
              disabled={decidingRequest || transferringOwnership}
            >
              <Button type="primary" danger loading={decidingRequest} disabled={transferringOwnership}>
                Duyệt
              </Button>
            </Popconfirm>
          </>
        )}
        {canTransferOwnership && !pendingRequest && member?.role === HouseholdMemberRoleEnum.MEMBER && (
          <Popconfirm
            title={`Chuyển quyền chủ hộ cho ${member.name}?`}
            description="Thành viên này sẽ trở thành chủ hộ ngay lập tức."
            okText="Chuyển quyền"
            cancelText="Hủy"
            onConfirm={onTransferOwnership}
            disabled={transferringOwnership || decidingRequest || requestsUnavailable}
          >
            <Button type="primary" loading={transferringOwnership} disabled={decidingRequest || requestsUnavailable}>
              Chuyển quyền chủ hộ
            </Button>
          </Popconfirm>
        )}
      </div>
    }
    centered
    width={520}
    style={{ maxWidth: "calc(100vw - 32px)" }}
  >
    {member && (
      <Descriptions column={1} size="small">
        <Descriptions.Item label="Tên">{member.name}</Descriptions.Item>
        <Descriptions.Item label="Vai trò">
          {member.role === HouseholdMemberRoleEnum.OWNER ? "Chủ hộ" : "Thành viên"}
        </Descriptions.Item>
        <Descriptions.Item label="Ngày tham gia">
          {new Date(member.joinedAt).toLocaleDateString("vi-VN")}
        </Descriptions.Item>
        {pendingRequest && (
          <Descriptions.Item label="Yêu cầu rời gia đình">
            Chờ duyệt · Gửi lúc {new Date(pendingRequest.createdAt).toLocaleString("vi-VN")}
          </Descriptions.Item>
        )}
      </Descriptions>
    )}
    {member && open && (
      <div className="mt-4 max-h-[45vh] overflow-y-auto">
        {canViewDietaryProfile ? (
          <MemberDietaryProfile key={member.id} viewerId={viewerId} memberId={member.id} />
        ) : (
          <Alert type="info" message="Chỉ thành viên của gia đình này mới xem được hồ sơ ăn uống." />
        )}
      </div>
    )}
  </Modal>
);