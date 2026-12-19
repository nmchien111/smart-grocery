import React, { useState } from "react";
import {
  Alert,
  Button,
  Card,
  Drawer,
  Empty,
  Form,
  Input,
  Modal,
  Pagination,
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
  HouseholdMemberRoleEnum,
  HouseholdStatusEnum,
} from "./household.model";

const isDesktop = () =>
  typeof window !== "undefined" && window.matchMedia("(min-width: 1024px)").matches;

const mapErrorMessage = (err: any): { title: string; description: string } => {
  const status = err?.status ?? err?.response?.status;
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
        "Chỉ OWNER mới có quyền cập nhật thông tin gia đình hoặc thao tác bị giới hạn bởi hệ thống.",
    };
  }
  return {
    title: "Thao tác không thành công",
    description: err?.message || "Đã xảy ra lỗi. Vui lòng thử lại.",
  };
};

export const HouseholdPage: React.FC = () => {
  const [selectedId, setSelectedId] = useState<string>();
  const [page, setPage] = useState(1);
  const { info } = useGlobalData();
  const isAdmin = info?.username === "admin" || info?.role?.type === RoleTypeEnum.SYSTEM;
  const {
    household,
    households,
    pagination,
    loading,
    isError,
    errors,
    creating,
    updating,
    createHouseholdAsync,
    updateHouseholdAsync,
    refetch,
  } = useHouseholdStore(selectedId, page);

  const [formOpen, setFormOpen] = useState(false);
  const [mode, setMode] = useState<"create" | "edit">("create");
  const [submitError, setSubmitError] = useState<{
    title: string;
    description: string;
  } | null>(null);
  const [form] = Form.useForm<CreateHouseholdRequest>();

  const isOwner = household?.currentMemberRole === HouseholdMemberRoleEnum.OWNER;
  const canEdit = (isOwner || isAdmin) && household?.status === HouseholdStatusEnum.ACTIVE;

  const openCreate = () => {
    setMode("create");
    setSubmitError(null);
    form.resetFields();
    setFormOpen(true);
  };

  const openEdit = () => {
    if (!household || !canEdit) return;
    setMode("edit");
    setSubmitError(null);
    form.setFieldsValue({
      name: household.name,
      code: household.code ?? undefined,
      note: household.note ?? undefined,
    });
    setFormOpen(true);
  };

  const handleSubmit = async () => {
    const values = await form.validateFields();
    setSubmitError(null);

    const payload: CreateHouseholdRequest = {
      name: values.name.trim(),
      code: values.code?.trim() || null,
      note: values.note?.trim() || null,
    };

    try {
      if (mode === "edit" && household?.id) {
        await updateHouseholdAsync({ id: household.id, ...payload });
      } else {
        await createHouseholdAsync(payload);
      }
      setFormOpen(false);
    } catch (err) {
      setSubmitError(mapErrorMessage(err));
    }
  };

  const formContent = (
    <Form form={form} layout="vertical" className="space-y-1">
      {submitError && (
        <Alert
          type="error"
          showIcon
          message={submitError.title}
          description={submitError.description}
          className="mb-4 rounded-xl"
        />
      )}
      <Form.Item
        name="name"
        label="Tên gia đình"
        rules={[{ required: true, message: "Vui lòng nhập tên gia đình" }]}
      >
        <Input
          placeholder="VD: Nhà nội, Căn hộ 12B..."
          maxLength={120}
          className="h-11 rounded-xl"
        />
      </Form.Item>
      <Form.Item name="code" label="Mã định danh (tùy chọn)">
        <Input placeholder="VD: HH-01" maxLength={50} className="h-11 rounded-xl" />
      </Form.Item>
      <Form.Item name="note" label="Ghi chú">
        <Input.TextArea rows={3} placeholder="Lưu ý chung của gia đình..." className="rounded-xl" />
      </Form.Item>
    </Form>
  );

  const desktopMode = isDesktop();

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
                onChange={(nextPage) => { setSelectedId(undefined); setPage(nextPage); }}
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
            description={errors[0]?.message || "Vui lòng kiểm tra kết nối và thử lại."}
            action={
              <Button size="small" onClick={() => refetch()}>
                Thử lại
              </Button>
            }
          />
        )}

        {/* 1. Chưa có gia đình */}
        {!loading && !isError && !household && (
          <Card className="rounded-2xl border-slate-200 dark:border-slate-800 dark:bg-slate-900 py-8">
            <Empty
              image={Empty.PRESENTED_IMAGE_SIMPLE}
              description={
                <div className="space-y-1">
                  <div className="font-medium text-slate-700 dark:text-slate-200">
                    Bạn chưa thuộc gia đình nào
                  </div>
                  <div className="text-xs text-slate-500 dark:text-slate-400">
                    Tạo gia đình mới để bắt đầu quản lý tủ lạnh, đi chợ và bữa ăn.
                  </div>
                </div>
              }
            >
              <Button
                type="primary"
                size="large"
                icon={<Icon icon="solar:add-circle-linear" width={20} />}
                onClick={openCreate}
                className="rounded-xl h-11 px-6"
              >
                Tạo gia đình
              </Button>
            </Empty>
          </Card>
        )}

        {/* 2. Đã có gia đình */}
        {!loading && !isError && household && (
          <Card className="rounded-2xl border-slate-200 dark:border-slate-800 dark:bg-slate-900 lg:p-2">
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2 flex-wrap">
                  <Tag
                    color={household.status === HouseholdStatusEnum.ACTIVE ? "green" : "default"}
                  >
                    {household.status === HouseholdStatusEnum.ACTIVE ? "Đang hoạt động" : "Lưu trữ"}
                  </Tag>
                  {isAdmin
                    ? <Tag color="blue">Quản trị hệ thống</Tag>
                    : <Tag color={isOwner ? "blue" : "default"}>{isOwner ? "OWNER" : "MEMBER"}</Tag>}
                </div>

                {!canEdit && (
                  <span className="text-xs text-slate-500 dark:text-slate-400">Chế độ chỉ xem</span>
                )}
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
                </div>

                <div className="sm:col-span-2">
                  <div className="text-xs text-slate-500 dark:text-slate-400">Ghi chú</div>
                  <div className="text-sm text-slate-700 dark:text-slate-300 mt-0.5 whitespace-pre-line">
                    {household.note || "Không có ghi chú"}
                  </div>
                </div>
              </div>
            </div>
          </Card>
        )}
      </div>

      {/* Form: Drawer trên mobile, Modal trên desktop */}
      {desktopMode ? (
        <Modal
          title={mode === "edit" ? "Chỉnh sửa gia đình" : "Tạo gia đình"}
          open={formOpen}
          onCancel={() => setFormOpen(false)}
          onOk={handleSubmit}
          okText={mode === "edit" ? "Lưu thay đổi" : "Tạo gia đình"}
          cancelText="Hủy"
          confirmLoading={creating || updating}
          destroyOnClose
        >
          {formContent}
        </Modal>
      ) : (
        <Drawer
          title={mode === "edit" ? "Chỉnh sửa gia đình" : "Tạo gia đình"}
          placement="bottom"
          height="auto"
          open={formOpen}
          onClose={() => setFormOpen(false)}
          destroyOnClose
          footer={
            <div className="flex justify-end gap-2">
              <Button onClick={() => setFormOpen(false)} className="rounded-xl">
                Hủy
              </Button>
              <Button
                type="primary"
                loading={creating || updating}
                onClick={handleSubmit}
                className="rounded-xl"
              >
                {mode === "edit" ? "Lưu thay đổi" : "Tạo gia đình"}
              </Button>
            </div>
          }
        >
          {formContent}
        </Drawer>
      )}
    </div>
  );
};

export default HouseholdPage;
