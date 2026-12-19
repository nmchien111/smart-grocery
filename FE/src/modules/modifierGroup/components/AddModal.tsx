import React, { useEffect, useState } from "react";
import { Input, Modal, Form, Button, Checkbox, Tabs } from "antd";
import { FormProps } from "antd/lib";
import SubmitButton from "@/shared/components/button/SubmitButton";
import { AddUpdateModalProps } from "@/shared/interfaces/common";
import { ModifierGroup } from "../modifierGroup.model";
import { randomId } from "@/shared/utils/common.util";
import { setFormCode, setFormErrors } from "@/shared/utils/form.util";
import Label from "@/shared/components/display/Label";
import { InputMoney } from "@/shared/components/input";
import useAppMessage from "@/shared/hooks/useAppMessage";
import { CLASSNAME } from "@/shared/constants/ui";
import { SegmentedToggle } from "@/shared/components/display/SegmentedToggle";
import Title from "@/shared/components/display/Title";
import { PlusIcon, TrashIcon } from "@heroicons/react/24/outline";
import { RecipeItemFormList } from "@/modules/recipeItem";

type ActiveTab = "info" | "recipe-item";

export const AddModifierGroupModal: React.FC<AddUpdateModalProps<ModifierGroup>> = ({
  open,
  loading,
  errors,
  onAdd,
  onClose,
}) => {
  const { message } = useAppMessage();
  const [activeTab, setActiveTab] = useState<ActiveTab>("info");
  const [form] = Form.useForm<ModifierGroup>();
  const id = randomId();
  const formValue = Form.useWatch([], form);
  const allowMultiple = Form.useWatch("allowMultiple", form);

  useEffect(() => {
    if (allowMultiple) return;

    const options = formValue?.options || [];
    let found = false;

    const newOptions = options.map((opt: any) => {
      if (opt?.defaultSelected && !found) {
        found = true;
        return opt;
      }
      return { ...opt, defaultSelected: false };
    });

    form.setFieldsValue({ options: newOptions });
  }, [allowMultiple]);

  useEffect(() => {
    if (!errors) return;
    setFormErrors(form, errors);
  }, [errors, form]);

  const validateRecipe = (values: ModifierGroup) => {
    const options = values.options || [];

    for (let i = 0; i < options.length; i++) {
      const opt = options[i];

      if (opt.useRecipe && (!opt.recipeItems || opt.recipeItems.length === 0)) {
        return {
          index: i,
          message: "Có lựa chọn đang bật liên kết kho nhưng chưa có dữ liệu",
        };
      }
    }

    return null;
  };

  const onFinish: FormProps<ModifierGroup>["onFinish"] = async (values: ModifierGroup) => {
    const error = validateRecipe(values);

    if (error) {
      setActiveTab("recipe-item");

      form.scrollToField(["options", error.index, "recipeItems"]);

      message.error(error.message);
      return;
    }

    const formattedData = {
      ...values,
      id,
      tempId: id,
    };

    onAdd?.(formattedData);
  };

  const handleCancel = () => {
    onClose?.();
    form.resetFields();
  };

  return (
    <Modal
      title="Thêm nhóm lựa chọn"
      open={open}
      onCancel={handleCancel}
      footer={null}
      maskClosable={false}
      centered
      width={724}
      afterOpenChange={(open) => {
        if (!open) {
          form.resetFields();
          setActiveTab("info");
          return;
        }
      }}
      className="full-screen-modal"
      destroyOnClose
    >
      <Form
        layout="vertical"
        autoComplete="off"
        className="flex flex-col h-full"
        form={form}
        onFinish={onFinish}
        onFinishFailed={({ errorFields }) => {
          if (!errorFields.length) return;

          const firstError = errorFields[0];
          const namePath = firstError.name;
          const pathStr = namePath.join(".");

          if (pathStr.includes("recipeItems")) {
            setActiveTab("recipe-item");
          } else {
            setActiveTab("info");
          }

          // scroll tới field
          form.scrollToField(namePath);

          message.error("Vui lòng kiểm tra lại thông tin");
        }}
        initialValues={{ canLogin: false }}
      >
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
              <div className="flex flex-col">
                <div className="flex h-6 items-center justify-between">
                  <Label title="Tên nhóm lựa chọn" required bold />

                  <Form.Item name="allowMultiple" valuePropName="checked" noStyle>
                    <Checkbox>Cho phép chọn nhiều</Checkbox>
                  </Form.Item>
                </div>
                <Form.Item
                  name="name"
                  rules={[
                    {
                      required: true,
                      message: "Nhập tên nhóm lựa chọn",
                    },
                  ]}
                >
                  <Input
                    placeholder="Nhập tên nhóm lựa chọn"
                    className={`${CLASSNAME.inputHeight} w-full`}
                  />
                </Form.Item>
              </div>

              <Form.List name="options">
                {(fields, { add, remove }) => (
                  <div className="flex flex-col w-full gap-4">
                    <div className="flex items-center gap-6">
                      <Title content="Danh sách lựa chọn" />

                      <Button
                        loading={loading}
                        className={`${CLASSNAME.inputHeight} text-primary border border-primary hover:bg-primary/20`}
                        onClick={() => add({ tempId: randomId() })}
                      >
                        <PlusIcon className="h-4" />
                        Thêm lựa chọn
                      </Button>
                    </div>

                    <table className="w-full table-fixed">
                      <colgroup>
                        <col className="w-[calc(50%-48px)]" />
                        <col className="w-1/4" />
                        <col className="w-1/4" />
                        <col className="w-12" />
                      </colgroup>
                      <tbody>
                        {fields.map(({ key, name, ...restField }) => {
                          const options = formValue?.options || [];
                          const option = options[name];
                          return (
                            <tr key={key}>
                              <td>
                                <div className="flex flex-col">
                                  <div className="flex gap-4 h-6 items-center justify-between">
                                    <Label title={`Lựa chọn ${name + 1}`} />

                                    <Form.Item
                                      {...restField}
                                      name={[name, "defaultSelected"]}
                                      valuePropName="checked"
                                      noStyle
                                    >
                                      {allowMultiple ? (
                                        <Checkbox>Chọn mặc định</Checkbox>
                                      ) : (
                                        <Checkbox
                                          checked={
                                            formValue?.options?.[name]?.defaultSelected || false
                                          }
                                          onChange={() => {
                                            const newOptions = options.map(
                                              (opt: any, idx: number) => ({
                                                ...opt,
                                                defaultSelected: idx === name,
                                              }),
                                            );

                                            form.setFieldsValue({ options: newOptions });
                                          }}
                                        >
                                          Chọn mặc định
                                        </Checkbox>
                                      )}
                                    </Form.Item>
                                  </div>
                                  <Form.Item
                                    {...restField}
                                    name={[name, "name"]}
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
                                <Form.Item
                                  {...restField}
                                  name={[name, "price"]}
                                  label={<Label title="Giá cộng thêm" />}
                                >
                                  <InputMoney notRightAlign placeholder="Giá cộng thêm" />
                                </Form.Item>
                              </td>
                              <td>
                                <div className="flex flex-col">
                                  <div className="flex gap-4 h-6 items-center justify-end">
                                    <Form.Item
                                      {...restField}
                                      name={[name, "useRecipe"]}
                                      noStyle
                                      valuePropName="checked"
                                    >
                                      <Checkbox
                                        onChange={(e) => {
                                          const checked = e.target.checked;

                                          if (!checked) {
                                            options[name] = {
                                              ...options[name],
                                              recipeItems: [],
                                            };

                                            form.setFieldValue("options", options);
                                          }
                                        }}
                                      >
                                        Liên kết kho
                                      </Checkbox>
                                    </Form.Item>
                                  </div>
                                  <Form.Item {...restField} name={[name, "cost"]}>
                                    <InputMoney
                                      notRightAlign
                                      placeholder="Giá vốn"
                                      disabled={!option?.useRecipe}
                                    />
                                  </Form.Item>
                                </div>
                              </td>
                              <td>
                                <button
                                  type="button"
                                  onClick={() => {
                                    remove(name);
                                  }}
                                  className="text-red-400 hover:text-red-500 w-full flex justify-center"
                                >
                                  <TrashIcon className="w-5 h-5" />
                                </button>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                )}
              </Form.List>
            </div>

            <RecipeItemFormList
              listKey="options"
              hidden={activeTab === "info"}
              form={form}
              listValue={formValue?.options || []}
            />
          </div>
        </div>

        <div className="flex w-full justify-center mt-4">
          <SubmitButton loading={loading} onCancel={handleCancel} />
        </div>
      </Form>
    </Modal>
  );
};
