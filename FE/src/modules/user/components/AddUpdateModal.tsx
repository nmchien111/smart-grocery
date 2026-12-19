import React, { useEffect } from "react";
import { Input, Modal, Form, Checkbox } from "antd";
import { FormProps } from "antd/lib";
import SubmitButton from "@/shared/components/button/SubmitButton";
import {
  AttributeTypeEnum,
  FileCategoryEnum,
  FileEntityEnum,
  RoleTypeEnum,
} from "@/shared/constants/enum";
import { AddUpdateModalProps } from "@/shared/interfaces/common";
import { User } from "../user.model";
import { randomId } from "@/shared/utils/common.util";
import { useAddressSelector } from "@/shared/hooks/useAddressSelector";
import { setFormCode, setFormErrors } from "@/shared/utils/form.util";
import { parseFormDataDates } from "@/shared/utils/date.util";
import AvatarUpload from "@/shared/components/upload/AvatarUpload";
import { getMainImage } from "@/shared/utils/file.util";
import Label from "@/shared/components/display/Label";
import { DatePickerCustom } from "@/shared/components/input";
import useAppMessage from "@/shared/hooks/useAppMessage";
import { AttributeManagerSelect } from "@/modules/attribute";
import { RoleTreeSelect } from "@/modules/role";
import StoreSelect from "@/modules/store/components/StoreSelect";
import { CLASSNAME } from "@/shared/constants/ui";

export const AddUpdateUserModal: React.FC<AddUpdateModalProps<User>> = ({
  open,
  editData,
  loading,
  errors,
  onAdd,
  onEdit,
  onClose,
}) => {
  const { message } = useAppMessage();
  const [form] = Form.useForm<User>();
  const store = Form.useWatch("store", form);
  const canLogin = Form.useWatch("canLogin", form);
  const position = Form.useWatch("position", form);
  const role = Form.useWatch("role", form);
  const state = Form.useWatch(["address", "state"], form);
  const id = editData?.id || randomId();
  const { provinces, wards } = useAddressSelector(state);

  useEffect(() => {
    if (!errors) return;
    setFormErrors(form, errors);
  }, [errors, form]);

  const onFinish: FormProps<User>["onFinish"] = async (values: User) => {
    const formattedData = {
      ...values,
      id,
      tempId: id,
    };

    if (editData) {
      onEdit?.(formattedData);
    } else {
      onAdd?.(formattedData);
    }
  };

  const handleCancel = () => {
    onClose?.();
    form.resetFields();
  };

  return (
    <Modal
      title={editData ? "Chỉnh sửa thông tin nhân sự" : "Thêm nhân sự"}
      open={open}
      onCancel={handleCancel}
      footer={null}
      maskClosable={false}
      centered
      width={"fit-content"}
      afterOpenChange={(open) => {
        if (!open) {
          form.resetFields();
          return;
        }
        if (!editData) {
          setFormCode({ form, type: "user", field: "code" });
          return;
        }
        const formattedData: any = parseFormDataDates({
          ...editData,
          password: editData?.password ? "********" : undefined,
          canLogin:
            typeof editData?.canLogin === "boolean"
              ? editData.canLogin
              : Boolean(editData?.username),
        });
        form.setFieldsValue(formattedData);
      }}
      destroyOnClose
    >
      <Form
        layout="vertical"
        autoComplete="off"
        className="flex flex-col"
        form={form}
        onFinish={onFinish}
        onFinishFailed={() => {
          message.error("Vui lòng kiểm tra lại thông tin");
        }}
        initialValues={{ canLogin: false }}
      >
        <div
          className={`flex items-start overflow-hidden gap-8 transition-all ease-in-out ${canLogin ? "w-[960px]" : "w-[472px]"}`}
        >
          <div
            className={`flex flex-col max-h-[70vh] overflow-y-auto scrollbar-hide pr-1 transition-[width] duration-300 ease-in-out ${canLogin ? "w-[560px]" : "w-full"}`}
          >
            <div className="relative">
              <div className="absolute bottom-0 left-0 mb-0">
                <Form.Item name="canLogin" valuePropName="checked" noStyle>
                  <Checkbox>Cho phép đăng nhập</Checkbox>
                </Form.Item>
              </div>

              <div style={{ width: 86, height: 86 }} className="mx-auto select-none">
                <AvatarUpload
                  shape="circle"
                  size={86}
                  limit={50}
                  entity={FileEntityEnum.USER}
                  category={FileCategoryEnum.AVATAR}
                  defaultFile={getMainImage(editData?.avatar)}
                  oId={id}
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4 mt-8">
              <Form.Item
                name="name"
                label={<Label title="Tên nhân sự" required />}
                rules={[
                  {
                    required: true,
                    message: "Vui lòng nhập tên nhân sự",
                  },
                ]}
              >
                <Input
                  placeholder="Nhập tên nhân sự"
                  className={`${CLASSNAME.inputHeight} w-full`}
                />
              </Form.Item>

              <Form.Item
                name="code"
                label={<Label title="Mã nhân sự" required />}
                rules={[
                  {
                    required: true,
                    message: "Vui lòng nhập mã nhân sự",
                  },
                ]}
                className="z-0"
              >
                <Input
                  placeholder="Nhập mã nhân sự"
                  className={`${CLASSNAME.inputHeight} w-full`}
                />
              </Form.Item>

              <Form.Item
                name="email"
                label={<Label title="Email" />}
                rules={[{ type: "email", message: "Email không hợp lệ" }]}
              >
                <Input placeholder="Nhập email" className={`${CLASSNAME.inputHeight} w-full`} />
              </Form.Item>

              <Form.Item
                name="phone"
                label={<Label title="Số điện thoại" />}
                rules={[
                  {
                    pattern: /^[0-9]{10,15}$/,
                    message: "Số điện thoại không hợp lệ",
                  },
                ]}
              >
                <Input
                  placeholder="Nhập số điện thoại"
                  className={`${CLASSNAME.inputHeight} w-full`}
                />
              </Form.Item>

              <Form.Item name="dob" label={<Label title="Ngày sinh" />}>
                <DatePickerCustom onlyDate />
              </Form.Item>

              <Form.Item name="positionId" label={<Label title="Vị trí công việc" />}>
                <AttributeManagerSelect
                  type={AttributeTypeEnum.EMPLOYEE_POSITION}
                  defaultData={position}
                  onChangeData={(value) => form.setFieldValue("position", value)}
                />
              </Form.Item>
            </div>

            <Form.Item name="position" hidden />

            <Form.Item name="note" label={<Label title="Ghi chú" />}>
              <Input.TextArea
                placeholder="Ghi chú"
                autoSize={{ minRows: 2, maxRows: 6 }}
                count={{
                  max: 250,
                  show: true,
                }}
              />
            </Form.Item>
          </div>

          {canLogin && (
            <div className="flex flex-col h-full w-1/2 gap-4 pt-5">
              <Form.Item
                name="username"
                label={<Label title="Tên đăng nhập" required={canLogin} />}
                rules={[
                  {
                    required: true,
                    message: "Vui lòng nhập tên đăng nhập",
                  },
                  {
                    pattern: /^(?!.*admin).*$/,
                    message: "Tên đăng nhập không được chứa 'admin'",
                  },
                ]}
              >
                <Input
                  placeholder="Nhập tên đăng nhập"
                  className={`${CLASSNAME.inputHeight} w-full`}
                />
              </Form.Item>
              <Form.Item
                name="password"
                label={<Label title="Mật khẩu" required />}
                rules={[
                  {
                    required: true,
                    message: "Vui lòng nhập mật khẩu",
                  },
                  {
                    min: 6,
                    message: "Mật khẩu phải có ít nhất 6 ký tự",
                  },
                ]}
              >
                <Input.Password
                  disabled={!!editData?.password}
                  placeholder="Nhập mật khẩu"
                  className={`${CLASSNAME.inputHeight} w-full`}
                />
              </Form.Item>
              <Form.Item
                name="roleId"
                label={<Label title="Vai trò" required={canLogin} />}
                rules={[
                  {
                    required: true,
                    message: "Vui lòng chọn vai trò",
                  },
                ]}
              >
                <RoleTreeSelect
                  defaultData={role}
                  onChangeData={(data) => form.setFieldValue("role", data)}
                />
              </Form.Item>
              <Form.Item name="role" hidden />

              {role?.type === RoleTypeEnum.STORE && (
                <>
                  <div className="p-3 bg-amber-50 border border-amber-200 rounded-xl flex items-start gap-3 dark:bg-amber-900/20 dark:border-amber-700">
                    <div className="mt-0.5">
                      {/* Icon cảnh báo (có thể dùng ExclamationTriangleIcon từ HeroIcons) */}
                      <svg
                        xmlns="http://www.w3.org/2000/svg"
                        viewBox="0 0 24 24"
                        fill="currentColor"
                        className="w-5 h-5 text-amber-700"
                      >
                        <path
                          fillRule="evenodd"
                          d="M9.401 3.003c1.155-2 4.043-2 5.197 0l7.355 12.748c1.154 2-.29 4.5-2.599 4.5H4.645c-2.309 0-3.752-2.5-2.598-4.5L9.401 3.003ZM12 8.25a.75.75 0 0 1 .75.75v3.75a.75.75 0 0 1-1.5 0V9a.75.75 0 0 1 .75-.75Zm0 8.25a.75.75 0 1 0 0-1.5.75.75 0 0 0 0 1.5Z"
                          clipRule="evenodd"
                        />
                      </svg>
                    </div>
                    <p className="text-[13px] leading-relaxed text-amber-900 m-0 dark:text-amber-300">
                      <span className="font-bold">Lưu ý:</span> Để thêm{" "}
                      <span className="font-bold">Nhân viên có vai trò toàn hệ thống</span> có thể
                      truy cập và quản lý tất cả cửa hàng.
                    </p>
                  </div>
                  <Form.Item
                    name="storeId"
                    label={<Label title="Cửa hàng" required />}
                    rules={[
                      {
                        required: true,
                        message: "Vui lòng chọn cửa hàng",
                      },
                    ]}
                  >
                    <StoreSelect
                      defaultData={store}
                      onChangeData={(value) => form.setFieldValue("store", value)}
                    />
                  </Form.Item>
                  <Form.Item name="store" hidden />
                </>
              )}
            </div>
          )}
        </div>

        <div className="flex w-full justify-center mt-4">
          <SubmitButton loading={loading} onCancel={handleCancel} />
        </div>
      </Form>
    </Modal>
  );
};
