import React, { useState } from "react";
import { App, Button, Checkbox, Form, FormProps, Input, Modal } from "antd";
import { ModifierGroup } from "../modifierGroup.model";
import { usePageState } from "@/shared/hooks/usePageState";
import { ModifierOption, useModifierOptionStore } from "@/modules/modifierOption";
import { SegmentedToggle } from "@/shared/components/display/SegmentedToggle";
import EditableInfoCol from "@/shared/components/display/EditableInfoCol";
import { CLASSNAME } from "@/shared/constants/ui";
import Label from "@/shared/components/display/Label";
import Title from "@/shared/components/display/Title";
import { PlusIcon } from "@heroicons/react/24/outline";
import { formatMoney } from "@/shared/utils/number.util";
import { InputMoney } from "@/shared/components/input";
import DropdownAction from "@/shared/components/dropdown/ActionMenu";
import { sortData } from "@/shared/utils/common.util";
import { RecipeItemDetailList } from "@/modules/recipeItem";
import SubmitButton from "@/shared/components/button/SubmitButton";

interface DetailModalProps {
  data?: ModifierGroup;
  open: boolean;
  loading: boolean;
  onClose?: () => void;
  onUpdate?: (data: Partial<ModifierGroup>) => void;
  onReload?: () => void;
}
type ActiveTab = "info" | "recipe-item";

export const DetailModifierGroupModal: React.FC<DetailModalProps> = ({
  data,
  open,
  loading,
  onClose,
  onUpdate,
  onReload,
}) => {
  if (!data) return <></>;
  const [activeTab, setActiveTab] = useState<ActiveTab>("info");

  const [form] = Form.useForm<ModifierOption>();
  const { modal, message } = App.useApp();
  const {
    open: openLine,
    setOpen,
    rowData,
    setRowData,

    pageAction,
  } = usePageState<ModifierOption>();
  const sortedOptions = sortData(data.options);
  const isAdding = !rowData && openLine;
  const isUpdating = !!rowData && openLine;

  const { creating, updating, create, update, remove } = useModifierOptionStore(
    { isLocked: true },
    () => {
      pageAction.handleClose();
      onReload?.();
    },
  );

  const handleUpdateGroup = onUpdate
    ? (updatedData: Partial<ModifierGroup>) => {
        onUpdate({
          ...updatedData,
          id: data.id,
        });
      }
    : undefined;

  const handleOpenAdd = onUpdate
    ? () => {
        setRowData(undefined);
        setOpen(true);
      }
    : undefined;

  const handleOpenUpdate = onUpdate
    ? (option: ModifierOption) => {
        form.setFieldsValue(option);
        setRowData(option);
        setOpen(true);
      }
    : undefined;

  const handleDelete = onUpdate
    ? (option: ModifierOption) => {
        modal.confirm({
          title: "Xác nhận xóa",
          content: `Bạn có chắc chắn muốn xóa lựa chọn "${option.name}"?`,
          okText: "Xóa",
          okType: "danger",
          cancelText: "Hủy",
          onOk: async () => {
            remove?.(option.id);
          },
        });
      }
    : undefined;

  const handleToggleAllowMultiple = onUpdate
    ? (allowMultiple: boolean) => {
        modal.confirm({
          title: "Xác nhận thay đổi",
          content: `Bạn có chắc chắn muốn ${allowMultiple ? "cho phép" : "không cho phép"} chọn nhiều?`,
          okText: "Xác nhận",
          cancelText: "Hủy",
          onOk: async () => {
            onUpdate({
              allowMultiple,
              id: data.id,
            });
          },
        });
      }
    : undefined;

  const onFinish: FormProps<ModifierOption>["onFinish"] = async (values) => {
    try {
      if (isAdding) {
        create?.({
          ...values,
          groupId: data.id,
        });
      } else {
        update?.({
          ...values,
          id: rowData?.id,
        });
      }
    } catch (error) {
      console.error("Error submitting form:", error);
      message.error("Đã xảy ra lỗi. Vui lòng thử lại.");
    }
  };

  return (
    <Modal
      title={"Chi tiết thông tin nhóm lựa chọn"}
      open={open}
      onCancel={onClose}
      footer={null}
      maskClosable={false}
      centered
      width={764}
      height="calc(100vh - 20px)"
      className="full-screen-modal"
      destroyOnClose
    >
      <div className="flex flex-col h-full">
        <div className="flex flex-col gap-6 h-[calc(100%-52px)]">
          <SegmentedToggle<ActiveTab>
            value={activeTab}
            onChange={setActiveTab}
            options={[
              { label: "Thông tin nhóm lựa chọn", value: "info" },
              { label: "Liên kết kho", value: "recipe-item" },
            ]}
          />
          <div className="flex flex-col h-[calc(100%-68px)] overflow-y-auto scrollbar-hide">
            <div className={`flex flex-col ${activeTab === "info" ? "" : "hidden"}`}>
              <div className="flex flex-col relative">
                <div className="flex h-6 items-center gap-4 absolute right-0 top-0">
                  <Checkbox
                    checked={data.allowMultiple}
                    disabled={!handleToggleAllowMultiple}
                    onChange={(e) => handleToggleAllowMultiple?.(e.target.checked)}
                  >
                    Cho phép chọn nhiều
                  </Checkbox>
                </div>

                <EditableInfoCol<ModifierGroup>
                  bold
                  paddingBottom
                  label="Tên nhóm lựa chọn"
                  value={data.name}
                  fieldKey={"name"}
                  required
                  editComponent={
                    <Input
                      placeholder="Nhập tên nhóm lựa chọn"
                      className={`${CLASSNAME.inputHeight} w-full`}
                    />
                  }
                  onUpdate={handleUpdateGroup}
                />
              </div>

              <Form
                layout="vertical"
                form={form}
                onFinish={onFinish}
                className="flex flex-col w-full gap-4"
              >
                <div className="flex items-center gap-6">
                  <Title content="Danh sách lựa chọn" />
                  {handleOpenAdd && (
                    <Button
                      loading={creating || updating}
                      disabled={isAdding || isUpdating}
                      className={`${CLASSNAME.inputHeight} text-primary border border-primary hover:bg-primary/20`}
                      onClick={handleOpenAdd}
                    >
                      <PlusIcon className="h-4" />
                      Thêm lựa chọn
                    </Button>
                  )}
                </div>

                <table className="w-full table-fixed">
                  <colgroup>
                    <col className="w-[calc(50%-72px)]" />
                    <col className="w-1/4" />
                    <col className="w-1/4" />
                    {onUpdate && <col style={{ width: 72 }} />}
                  </colgroup>
                  <tbody>
                    {sortedOptions.map((opt, idx) => {
                      const isUpdatingRow = isUpdating && rowData?.id === opt.id;
                      return (
                        <tr key={opt.id}>
                          <td>
                            <div className="flex flex-col">
                              <div className="flex gap-4 h-6 items-center justify-between">
                                <Label title={`Lựa chọn ${idx + 1}`} bold width={"fit-content"} />

                                {isUpdatingRow ? (
                                  <Form.Item name="defaultSelected" valuePropName="checked" noStyle>
                                    <Checkbox>Chọn mặc định</Checkbox>
                                  </Form.Item>
                                ) : (
                                  <Checkbox checked={opt.defaultSelected} disabled>
                                    Chọn mặc định
                                  </Checkbox>
                                )}
                              </div>
                              {isUpdatingRow ? (
                                <Form.Item
                                  name="name"
                                  rules={[
                                    {
                                      required: true,
                                      message: "Nhập tên lựa chọn",
                                    },
                                  ]}
                                >
                                  <Input
                                    placeholder="Tên lựa chọn"
                                    className={`${CLASSNAME.inputHeight} w-full`}
                                  />
                                </Form.Item>
                              ) : (
                                <EditableInfoCol<ModifierOption> paddingBottom value={opt.name} />
                              )}
                            </div>
                          </td>
                          <td>
                            {isUpdatingRow ? (
                              <Form.Item name="price" label={<Label title="Giá cộng thêm" bold />}>
                                <InputMoney notRightAlign placeholder="Giá cộng thêm" />
                              </Form.Item>
                            ) : (
                              <EditableInfoCol<ModifierOption>
                                bold
                                paddingBottom
                                label="Giá cộng thêm"
                                value={formatMoney(opt.price)}
                              />
                            )}
                          </td>
                          <td>
                            <div className="flex flex-col">
                              <div className="flex gap-4 h-6 items-center justify-end">
                                {isUpdatingRow ? (
                                  <Form.Item name="useRecipe" valuePropName="checked" noStyle>
                                    <Checkbox> Liên kết kho</Checkbox>
                                  </Form.Item>
                                ) : (
                                  <Checkbox checked={opt.useRecipe} disabled>
                                    Liên kết kho
                                  </Checkbox>
                                )}
                              </div>
                              {isUpdatingRow ? (
                                <Form.Item name="cost">
                                  <InputMoney notRightAlign placeholder="Giá vốn" />
                                </Form.Item>
                              ) : (
                                <EditableInfoCol<ModifierOption>
                                  paddingBottom
                                  value={formatMoney(opt.cost)}
                                />
                              )}
                            </div>
                          </td>
                          {onUpdate && (
                            <td className="text-end">
                              {isUpdatingRow ? (
                                <SubmitButton
                                  type="default"
                                  loading={updating}
                                  onCancel={() => {
                                    pageAction.handleClose();
                                    form.resetFields();
                                  }}
                                />
                              ) : (
                                <DropdownAction
                                  onEdit={() => handleOpenUpdate?.(opt)}
                                  onDelete={() => handleDelete?.(opt)}
                                />
                              )}
                            </td>
                          )}
                        </tr>
                      );
                    })}

                    {isAdding && (
                      <tr key={"adding-row"}>
                        <td>
                          <div className="flex flex-col">
                            <div className="flex gap-4 h-6 items-center justify-between">
                              <Label
                                title={`Lựa chọn ${sortedOptions?.length + 1}`}
                                bold
                                width={"fit-content"}
                              />

                              <Form.Item name="defaultSelected" valuePropName="checked" noStyle>
                                <Checkbox>Chọn mặc định</Checkbox>
                              </Form.Item>
                            </div>
                            <Form.Item
                              name="name"
                              rules={[
                                {
                                  required: true,
                                  message: "Nhập tên lựa chọn",
                                },
                              ]}
                            >
                              <Input
                                placeholder="Tên lựa chọn"
                                className={`${CLASSNAME.inputHeight} w-full`}
                              />
                            </Form.Item>
                          </div>
                        </td>
                        <td>
                          <Form.Item name="price" label={<Label title="Giá cộng thêm" bold />}>
                            <InputMoney notRightAlign placeholder="Giá cộng thêm" />
                          </Form.Item>
                        </td>
                        <td>
                          <div className="flex flex-col">
                            <div className="flex gap-4 h-6 items-center justify-end">
                              <Form.Item name="useRecipe" valuePropName="checked" noStyle>
                                <Checkbox> Liên kết kho</Checkbox>
                              </Form.Item>
                            </div>
                            <Form.Item name="cost">
                              <InputMoney notRightAlign placeholder="Giá vốn" />
                            </Form.Item>
                          </div>
                        </td>
                        <td className="text-end">
                          <SubmitButton
                            type="default"
                            loading={creating}
                            onCancel={() => {
                              pageAction.handleClose();
                              form.resetFields();
                            }}
                          />
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </Form>
            </div>

            <RecipeItemDetailList
              data={sortedOptions}
              editable={!!handleUpdateGroup}
              hidden={activeTab !== "recipe-item"}
              listKey="options"
              onReload={onReload}
            />
          </div>
        </div>
      </div>
    </Modal>
  );
};
