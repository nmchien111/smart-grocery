import React from "react";
import { Alert, Form, Input, Modal } from "antd";
import { CreateHouseholdRequest, Household } from "../household.model";

interface AddUpdateHouseholdModalProps {
  open: boolean;
  editData: Household | null;
  loading: boolean;
  error: { title: string; description: string } | null;
  onSubmit: (data: CreateHouseholdRequest) => Promise<void>;
  onClose: () => void;
}

export const AddUpdateHouseholdModal: React.FC<AddUpdateHouseholdModalProps> = ({
  open,
  editData,
  loading,
  error,
  onSubmit,
  onClose,
}) => {
  const [form] = Form.useForm<CreateHouseholdRequest>();

  const handleFinish = async (values: CreateHouseholdRequest) => {
    await onSubmit({
      name: values.name.trim(),
      code: values.code?.trim() || null,
      note: values.note?.trim() || null,
    });
  };

  return (
    <Modal
      title={editData ? "Chỉnh sửa gia đình" : "Tạo gia đình"}
      open={open}
      onCancel={onClose}
      onOk={() => form.submit()}
      okText={editData ? "Lưu thay đổi" : "Tạo gia đình"}
      cancelText="Hủy"
      confirmLoading={loading}
      cancelButtonProps={{ disabled: loading }}
      closable={!loading}
      maskClosable={false}
      keyboard={!loading}
      centered
      width={520}
      style={{ maxWidth: "calc(100vw - 32px)" }}
      afterOpenChange={(isOpen) => {
        form.resetFields();
        if (isOpen && editData) {
          form.setFieldsValue({
            name: editData.name,
            code: editData.code ?? undefined,
            note: editData.note ?? undefined,
          });
        }
      }}
      destroyOnClose
    >
      <Form form={form} layout="vertical" className="space-y-1" onFinish={handleFinish}>
        {error && (
          <Alert
            type="error"
            showIcon
            message={error.title}
            description={error.description}
            className="mb-4 rounded-xl"
          />
        )}
        <Form.Item
          name="name"
          label="Tên gia đình"
          rules={[
            { required: true, whitespace: true, message: "Vui lòng nhập tên gia đình" },
            { max: 120, message: "Tên gia đình không được vượt quá 120 ký tự" },
          ]}
        >
          <Input placeholder="VD: Nhà nội, Căn hộ 12B..." maxLength={120} className="h-11 rounded-xl" />
        </Form.Item>
        <Form.Item name="code" label="Mã định danh (tùy chọn)" rules={[{ max: 50 }]}>
          <Input placeholder="VD: HH-01" maxLength={50} className="h-11 rounded-xl" />
        </Form.Item>
        <Form.Item name="note" label="Ghi chú">
          <Input.TextArea rows={3} placeholder="Lưu ý chung của gia đình..." className="rounded-xl" />
        </Form.Item>
      </Form>
    </Modal>
  );
};