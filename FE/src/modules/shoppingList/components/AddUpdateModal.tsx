import React, { useEffect } from "react";
import { App, Form, Input, Modal, Select } from "antd";
import type { FormProps } from "antd";
import { AddUpdateModalProps } from "@/shared/interfaces/common";
import { ShoppingListStatusEnum } from "@/shared/constants/enum";
import { setFormErrors } from "@/shared/utils/form.util";
import Label from "@/shared/components/display/Label";
import SubmitButton from "@/shared/components/button/SubmitButton";
import { CLASSNAME } from "@/shared/constants/ui";
import { ShoppingList } from "../shoppingList.model";

interface AddUpdateShoppingListModalProps extends AddUpdateModalProps<ShoppingList> {
  householdId?: string;
}

const STATUS_OPTIONS = [
  { value: ShoppingListStatusEnum.OPEN, label: "Đang mở" },
  { value: ShoppingListStatusEnum.PARTIAL, label: "Đang mua dở" },
  { value: ShoppingListStatusEnum.COMPLETED, label: "Đã hoàn tất" },
];

type ShoppingListFormValues = {
  name: string;
  description?: string;
  status?: ShoppingListStatusEnum;
};

export const AddUpdateShoppingListModal: React.FC<AddUpdateShoppingListModalProps> = ({
  open,
  editData,
  householdId,
  loading,
  errors,
  onAdd,
  onEdit,
  onClose,
}) => {
  const { message } = App.useApp();
  const [form] = Form.useForm<ShoppingListFormValues>();
  const isEdit = Boolean(editData);

  useEffect(() => {
    if (!errors) return;
    setFormErrors(form, errors);
  }, [errors, form]);

  const handleAfterOpenChange = (isOpen: boolean) => {
    if (!isOpen) {
      form.resetFields();
      return;
    }

    if (editData) {
      form.setFieldsValue({
        name: editData.name,
        description: editData.description ?? "",
        status: editData.status ?? ShoppingListStatusEnum.OPEN,
      });
      return;
    }

    form.setFieldsValue({
      name: "",
      description: "",
    });
  };

  const onFinish: FormProps<ShoppingListFormValues>["onFinish"] = (values) => {
    const normalizedName = values.name.trim();
    const normalizedDescription = values.description?.trim() ?? "";

    if (editData) {
      onEdit?.({
        ...editData,
        name: normalizedName,
        description: normalizedDescription,
        status: values.status ?? editData.status,
      } as ShoppingList);
      return;
    }

    if (!householdId) {
      message.error("Vui lòng chọn hoặc tạo hộ gia đình trước khi tạo danh sách.");
      return;
    }

    onAdd?.({
      householdId,
      name: normalizedName,
      description: normalizedDescription,
    } as ShoppingList);
  };

  const handleCancel = () => {
    form.resetFields();
    onClose?.();
  };

  return (
    <Modal
      title={isEdit ? "Chỉnh sửa danh sách đi chợ" : "Tạo danh sách đi chợ"}
      open={open}
      onCancel={handleCancel}
      footer={null}
      maskClosable={false}
      centered
      width={520}
      afterOpenChange={handleAfterOpenChange}
      destroyOnClose
    >
      <Form<ShoppingListFormValues>
        form={form}
        layout="vertical"
        onFinish={onFinish}
        className="flex flex-col gap-3 pt-2"
      >
        <Form.Item
          name="name"
          label={<Label title="Tên danh sách" required />}
          rules={[
            { required: true, message: "Vui lòng nhập tên danh sách đi chợ" },
            { max: 255, message: "Tên danh sách tối đa 255 ký tự" },
          ]}
        >
          <Input
            placeholder="Ví dụ: Đi chợ cuối tuần, Mua đồ nấu lẩu..."
            className={CLASSNAME.inputHeight}
          />
        </Form.Item>

        {isEdit && (
          <Form.Item
            name="status"
            label={<Label title="Trạng thái" required />}
            rules={[{ required: true, message: "Vui lòng chọn trạng thái" }]}
          >
            <Select options={STATUS_OPTIONS} className={CLASSNAME.inputHeight} />
          </Form.Item>
        )}

        <Form.Item name="description" label={<Label title="Ghi chú / Mô tả" />}>
          <Input.TextArea
            rows={3}
            placeholder="Ghi chú thêm về ngân sách, siêu thị hoặc khung giờ đi..."
          />
        </Form.Item>

        <div className="flex justify-end pt-2">
          <SubmitButton loading={loading} onCancel={handleCancel} />
        </div>
      </Form>
    </Modal>
  );
};
