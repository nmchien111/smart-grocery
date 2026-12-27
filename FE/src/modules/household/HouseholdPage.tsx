import React, { useState } from "react";
import {
  Alert,
  App,
  Button,
  Card,
  Empty,
  Form,
  Input,
  Modal,
  Pagination,
  Popconfirm,
  Select,
  Skeleton,
  Tag,
  Typography,
} from "antd";
import { Icon } from "@iconify/react";
import { useHouseholdStore } from "@/modules/household/household.store";
import { RoleTypeEnum } from "@/shared/constants/enum";
import { useGlobalData } from "@/shared/hooks/useGlobalData";
import {
  CreateHouseholdRequest,
  Household,
  HouseholdMemberRoleEnum,
  HouseholdStatusEnum,
  InviteCodeResponse,
} from "./household.model";
import { AddUpdateHouseholdModal } from "./components/AddUpdateModal";
import { HouseholdMembers } from "./components/HouseholdMembers";
import { HouseholdLeaveButton } from "./components/HouseholdLeaveButton";

const mapErrorMessage = (err: unknown): { title: string; description: string } => {
  const error =
    typeof err === "object" && err !== null
      ? (err as { statusCode?: number; message?: string })
      : {};
  const status = error.statusCode;
  if (status === 409) {
    return {
      title: "Bạn đã thuộc một gia đình",
      description:
        "Mỗi tài khoản chỉ được tham gia tối đa một gia đình đang hoạt động. Vui lòng tải lại để đồng bộ.",
    };
  }
  if (status === 403) {
    return {
      title: "Không đủ quyền thực hiện",
      description:
        error.message ||
        "Chỉ OWNER mới có quyền cập nhật thông tin gia đình hoặc thao tác bị giới hạn bởi hệ thống.",
    };
  }
  if (status === 429) {
    return {
      title: "Quá nhiều lần thử",
      description: error.message || "Vui lòng thử lại sau.",
    };
  }
  return {
    title: "Thao tác không thành công",
    description: error.message || "Đã xảy ra lỗi. Vui lòng thử lại.",
  };
};

export const HouseholdPage: React.FC = () => {
  const [selectedId, setSelectedId] = useState<string>();
  const [page, setPage] = useState(1);
  const { info } = useGlobalData();
  const isAdmin = info?.username === "admin" || info?.role?.type === RoleTypeEnum.SYSTEM;
  const {
    household: selectedHousehold,
    ownHousehold,
    households,
    pagination,
    loading,
    ownError,
    listLoading,
    isError,
    errors,
    creating,
    updating,
    createHouseholdAsync,
    updateHouseholdAsync,
    createInviteAsync,
    creatingInvite,
    resetInvite,
    revokeInviteAsync,
    revokingInvite,
    joinHouseholdAsync,
    joiningHousehold,
    resetJoin,
    transferOwnershipAsync,
    transferringOwnership,
    refetch,
  } = useHouseholdStore(selectedId, page, true);
  const { message } = App.useApp();

  const [formOpen, setFormOpen] = useState(false);
  const [joinOpen, setJoinOpen] = useState(false);
  const [inviteOpen, setInviteOpen] = useState(false);
  const [inviteData, setInviteData] = useState<InviteCodeResponse | null>(null);
  const [inviteError, setInviteError] = useState<string | null>(null);
  const [joinError, setJoinError] = useState<string | null>(null);
  const [editingHousehold, setEditingHousehold] = useState<Household | null>(null);
  const [submitError, setSubmitError] = useState<{
    title: string;
    description: string;
  } | null>(null);
  const [joinForm] = Form.useForm<{ inviteCode: string }>();

  const household = isAdmin ? selectedHousehold : ownHousehold;

  const isOwner =
    !!household &&
    household.id === ownHousehold?.id &&
    ownHousehold.currentMemberRole === HouseholdMemberRoleEnum.OWNER;
  const canManageOwnInvite =
    ownHousehold?.currentMemberRole === HouseholdMemberRoleEnum.OWNER &&
    ownHousehold.status === HouseholdStatusEnum.ACTIVE &&
    ownHousehold.isActive;
  const canEdit = (isOwner || isAdmin) && household?.status === HouseholdStatusEnum.ACTIVE;

  const closeJoin = () => {
    if (joiningHousehold) return;
    setJoinOpen(false);
    setJoinError(null);
    joinForm.resetFields();
    resetJoin();
  };

  const handleJoin = async ({ inviteCode }: { inviteCode: string }) => {
    setJoinError(null);
    try {
      await joinHouseholdAsync(inviteCode.trim().toLowerCase());
      setJoinOpen(false);
      joinForm.resetFields();
      resetJoin();
    } catch (error) {
      setJoinError(mapErrorMessage(error).description);
    }
  };

  const closeInvite = () => {
    if (creatingInvite || revokingInvite) return;
    setInviteOpen(false);
    setInviteData(null);
    setInviteError(null);
    resetInvite();
  };

  const handleCreateInvite = async () => {
    if (!ownHousehold || !canManageOwnInvite) return;
    setInviteError(null);
    try {
      const response = await createInviteAsync(ownHousehold.id);
      if (!response.data?.inviteCode || !response.data.inviteExpiresAt) {
        throw new Error("Máy chủ không trả về mã mời hợp lệ");
      }
      setInviteData(response.data);
      resetInvite();
    } catch (error) {
      setInviteError(mapErrorMessage(error).description);
    }
  };

  const handleRevokeInvite = async () => {
    if (!ownHousehold || !canManageOwnInvite) return;
    setInviteError(null);
    try {
      await revokeInviteAsync(ownHousehold.id);
      setInviteData(null);
      resetInvite();
      message.success("Đã thu hồi mã mời");
    } catch (error) {
      setInviteError(mapErrorMessage(error).description);
    }
  };

  const handleCopyInvite = async () => {
    if (!inviteData) return;
    try {
      await navigator.clipboard.writeText(inviteData.inviteCode);
      message.success("Đã sao chép mã mời");
    } catch {
      message.error("Không thể sao chép. Vui lòng chọn và sao chép mã thủ công.");
    }
  };

  const openCreate = () => {
    setEditingHousehold(null);
    setSubmitError(null);
    setFormOpen(true);
  };

  const openEdit = () => {
    if (!household || !canEdit) return;
    setEditingHousehold(household);
    setSubmitError(null);
    setFormOpen(true);
  };

  const handleSubmit = async (payload: CreateHouseholdRequest) => {
    setSubmitError(null);

    try {
      if (editingHousehold) {
        await updateHouseholdAsync({ id: editingHousehold.id, ...payload });
      } else {
        await createHouseholdAsync(payload);
      }
      setFormOpen(false);
    } catch (err) {
      setSubmitError(mapErrorMessage(err));
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 pb-24 lg:pb-10">
      <div className="mx-auto w-full max-w-3xl px-4 pt-4 sm:px-6 lg:pt-8 space-y-4">
        <div className="flex items-center justify-between gap-3">
          <div>
            <Typography.Title level={4} className="!mb-0 dark:!text-slate-100">
              {isAdmin ? "Quản lý gia đình" : "Gia đình của tôi"}
            </Typography.Title>
            <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400">
              Thông tin hộ gia đình đang hoạt động
            </p>
          </div>
          {household && canEdit && (
            <Button
              type="primary"
              icon={<Icon icon="solar:pen-linear" width={18} />}
              onClick={openEdit}
              className="rounded-xl h-10"
            >
              Chỉnh sửa
            </Button>
          )}
        </div>

        {isAdmin && households.length > 0 && (
          <div className="space-y-2">
            <Select
              className="w-full"
              value={household?.id}
              options={households.map((item) => ({ value: item.id, label: item.name }))}
              onChange={setSelectedId}
              aria-label="Chọn gia đình"
            />
            {(pagination?.totalRecords ?? 0) > 20 && (
              <Pagination
                current={page}
                pageSize={20}
                total={pagination?.totalRecords}
                showSizeChanger={false}
                onChange={(nextPage) => {
                  setSelectedId(undefined);
                  setPage(nextPage);
                }}
              />
            )}
          </div>
        )}

        {/* Trạng thái đang tải */}
        {loading && (
          <Card className="rounded-2xl border-slate-200 dark:border-slate-800 dark:bg-slate-900">
            <Skeleton active paragraph={{ rows: 4 }} />
          </Card>
        )}

        {/* Trạng thái lỗi tải / 403 */}
        {!loading && isError && (
          <Alert
            type="error"
            showIcon
            className="rounded-2xl"
            description={mapErrorMessage(ownError).description || errors[0]?.message}
            action={
              <Button size="small" onClick={() => refetch()}>
                Thử lại
              </Button>
            }
          />
        )}

        {/* 1. Chưa có gia đình */}
        {!loading && !isError && !ownHousehold && (
          <Card className="rounded-2xl border-slate-200 dark:border-slate-800 dark:bg-slate-900 py-8">
            <Empty
              image={Empty.PRESENTED_IMAGE_SIMPLE}
              description={
                <div className="space-y-1">
                  <div className="font-medium text-slate-700 dark:text-slate-200">
                    Bạn chưa thuộc gia đình nào
                  </div>
                  <div className="text-xs text-slate-500 dark:text-slate-400">
                    Tạo hoặc tham gia gia đình mới để bắt đầu sử dụng hệ thống.
                  </div>
                </div>
              }
            >
              <div className="flex flex-wrap justify-center gap-3">
                <Button
                  type="primary"
                  size="large"
                  onClick={openCreate}
                  className="rounded-xl h-11 px-6"
                >
                  Tạo gia đình
                </Button>
                <Button
                  size="large"
                  onClick={() => setJoinOpen(true)}
                  className="rounded-xl h-11 px-6"
                >
                  Tham gia bằng mã mời
                </Button>
              </div>
            </Empty>
          </Card>
        )}

        {!loading && !isError && isAdmin && ownHousehold && (
          <Card title="Gia đình của tôi" className="rounded-2xl">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <div className="font-semibold">{ownHousehold.name}</div>
                <Tag color={canManageOwnInvite ? "blue" : "default"}>
                  {ownHousehold.currentMemberRole === HouseholdMemberRoleEnum.OWNER
                    ? "OWNER"
                    : "MEMBER"}
                </Tag>
              </div>
              {ownHousehold.status === HouseholdStatusEnum.ACTIVE &&
                ownHousehold.isActive &&
                info?.id && (
                  <div className="flex flex-wrap items-center gap-2">
                    {canManageOwnInvite && (
                      <Button onClick={() => setInviteOpen(true)}>Quản lý mã mời</Button>
                    )}
                    <HouseholdLeaveButton household={ownHousehold} userId={info.id} />
                  </div>
                )}
            </div>
          </Card>
        )}

        {/* 2. Đã có gia đình */}
        {!loading && !isError && (!isAdmin || !listLoading) && household && (
          <>
            <Card className="rounded-2xl border-slate-200 dark:border-slate-800 dark:bg-slate-900 lg:p-2">
              <div className="space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2 flex-wrap">
                    <Tag
                      color={household.status === HouseholdStatusEnum.ACTIVE ? "green" : "default"}
                    >
                      {household.status === HouseholdStatusEnum.ACTIVE
                        ? "Đang hoạt động"
                        : "Lưu trữ"}
                    </Tag>
                    {isAdmin ? (
                      <Tag color="blue">Quản trị hệ thống</Tag>
                    ) : (
                      <Tag color={isOwner ? "blue" : "default"}>{isOwner ? "OWNER" : "MEMBER"}</Tag>
                    )}
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-1">
                  <div>
                    <div className="text-xs text-slate-500 dark:text-slate-400">Tên gia đình</div>
                    <div className="text-base font-semibold mt-0.5">{household.name}</div>
                  </div>

                  <div>
                    <div className="text-xs text-slate-500 dark:text-slate-400">Mã định danh</div>
                    <div className="text-sm font-medium mt-0.5">
                      {household.code || "Chưa thiết lập"}
                    </div>

                    {!isAdmin &&
                      household.status === HouseholdStatusEnum.ACTIVE &&
                      household.isActive &&
                      info?.id && (
                        <div className="mt-2 flex flex-wrap items-center gap-2">
                          {canManageOwnInvite && (
                            <Button onClick={() => setInviteOpen(true)}>Quản lý mã mời</Button>
                          )}
                          <HouseholdLeaveButton household={household} userId={info.id} />
                        </div>
                      )}
                  </div>
                </div>
              </div>
            </Card>

            {info?.id && (
              <HouseholdMembers
                key={`${household.id}:${info.id}`}
                householdId={household.id}
                userId={info.id}
                canTransferOwnership={
                  isOwner && household.status === HouseholdStatusEnum.ACTIVE && household.isActive
                }
                transferringOwnership={transferringOwnership}
                onTransferOwnership={(memberId) =>
                  transferOwnershipAsync({ householdId: household.id, memberId })
                }
              />
            )}
          </>
        )}
      </div>

      <Modal
        title="Tham gia gia đình"
        open={joinOpen}
        onCancel={closeJoin}
        footer={null}
        closable={!joiningHousehold}
        maskClosable={!joiningHousehold}
        keyboard={!joiningHousehold}
        destroyOnClose
      >
        <p className="mb-4 text-slate-500">
          Mỗi tài khoản chỉ được tham gia một gia đình tại một thời điểm.
        </p>
        {joinError && <Alert type="error" showIcon message={joinError} className="mb-4" />}
        <Form form={joinForm} layout="vertical" onFinish={handleJoin}>
          <Form.Item
            name="inviteCode"
            label="Mã mời"
            rules={[
              { required: true, message: "Vui lòng nhập mã mời" },
              { pattern: /^\s*[0-9a-fA-F]{32}\s*$/, message: "Mã mời phải gồm 32 ký tự hex" },
            ]}
          >
            <Input autoComplete="off" maxLength={64} placeholder="Nhập mã mời" />
          </Form.Item>
          <div className="flex justify-end gap-2">
            <Button onClick={closeJoin} disabled={joiningHousehold}>
              Hủy
            </Button>
            <Button type="primary" htmlType="submit" loading={joiningHousehold}>
              Tham gia
            </Button>
          </div>
        </Form>
      </Modal>

      <Modal
        title="Quản lý mã mời"
        open={inviteOpen}
        onCancel={closeInvite}
        footer={
          <Button onClick={closeInvite} disabled={creatingInvite || revokingInvite}>
            Đóng
          </Button>
        }
        closable={!creatingInvite && !revokingInvite}
        maskClosable={!creatingInvite && !revokingInvite}
        keyboard={!creatingInvite && !revokingInvite}
        destroyOnClose
      >
        <p className="mb-4 text-slate-500">
          Mã có hiệu lực 24 giờ và có thể dùng nhiều lần. Mã mới sẽ thay thế mã cũ.
        </p>
        {inviteError && <Alert type="error" showIcon message={inviteError} className="mb-4" />}
        {inviteData && (
          <div className="mb-4 space-y-2">
            <label htmlFor="household-invite-code" className="font-medium">
              Mã mời
            </label>
            <Input id="household-invite-code" value={inviteData.inviteCode} readOnly />
            <div className="text-sm text-slate-500">
              Hết hạn: {new Date(inviteData.inviteExpiresAt).toLocaleString("vi-VN")}
            </div>
            <Button onClick={handleCopyInvite}>Sao chép</Button>
          </div>
        )}
        {!inviteData && (
          <p className="mb-4 text-sm">Mã chỉ hiển thị sau khi tạo. Nếu đã đóng, hãy tạo mã mới.</p>
        )}
        <div className="flex flex-wrap gap-2">
          <Popconfirm
            title="Tạo mã mới sẽ vô hiệu hóa mã cũ. Tiếp tục?"
            onConfirm={handleCreateInvite}
            okText="Tạo mã"
            cancelText="Hủy"
            disabled={creatingInvite || revokingInvite}
          >
            <Button type="primary" loading={creatingInvite} disabled={revokingInvite}>
              Tạo mã mới
            </Button>
          </Popconfirm>
          <Popconfirm
            title="Thu hồi mã mời hiện tại?"
            onConfirm={handleRevokeInvite}
            okText="Thu hồi"
            cancelText="Hủy"
            disabled={creatingInvite || revokingInvite}
          >
            <Button danger loading={revokingInvite} disabled={creatingInvite}>
              Thu hồi mã
            </Button>
          </Popconfirm>
        </div>
      </Modal>

      <AddUpdateHouseholdModal
        open={formOpen}
        editData={editingHousehold}
        loading={creating || updating}
        error={submitError}
        onSubmit={handleSubmit}
        onClose={() => {
          if (creating || updating) return;
          setFormOpen(false);
          setSubmitError(null);
        }}
      />
    </div>
  );
};

export default HouseholdPage;
