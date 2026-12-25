import React, { useEffect } from "react";
import { Input, Modal, Form, Row, Col, Button } from "antd";
import { FormProps } from "antd/lib";
import { AddUpdateModalProps } from "@/shared/interfaces/common";
import { ShoppingList } from "../shoppingList.model";
import { randomId } from "@/shared/utils/common.util";
import { setFormCode, setFormErrors } from "@/shared/utils/form.util";
import Label from "@/shared/components/display/Label";
import SubmitButton from "@/shared/components/button/SubmitButton";
import { CLASSNAME } from "@/shared/constants/ui";
import Title from "@/shared/components/display/Title";
import {
  Attribute,
  AttributeManagerMultipleSelect,
  AttributeManagerSelect,
} from "@/modules/attribute";
import { AttributeTypeEnum } from "@/shared/constants/enum";
import { InputMoney, InputQuantity } from "@/shared/components/input";
import { useGlobalData } from "@/shared/hooks/useGlobalData";
import { useAutoResetItem } from "@/shared/hooks/useAutoResetItem";
import { MagnifyingGlassIcon, TrashIcon } from "@heroicons/react/24/outline";
import { collectShoppingListUnit } from "../shoppingList.util";

export const AddUpdateShoppingListModal: React.FC<AddUpdateModalProps<ShoppingList>> = ({
  open,
  editData,
  loading,
  errors,
  onAdd,
  onEdit,
  onClose,
}) => {
  const [form] = Form.useForm<ShoppingList>();
  const id = editData?.id || randomId();
  const baseUnit = Form.useWatch("baseUnit", form);
  const { currentStore } = useGlobalData();

  const formValue = Form.useWatch([], form);
  const [defaultExtraUnit, setDefaultExtraUnit] = useAutoResetItem<Attribute>();

  const isSingleStore = !!currentStore;

  useEffect(() => {
    if (!errors) return;
    setFormErrors(form, errors);
  }, [errors, form]);

  const onFinish: FormProps<ShoppingList>["onFinish"] = async (values: ShoppingList) => {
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
      title={editData ? "Chỉnh sửa thông tin nguyên liệu" : "Thêm nguyên liệu"}
      open={open}
      onCancel={handleCancel}
      footer={null}
      maskClosable={false}
      centered
      width={"640px"}
      afterOpenChange={(open) => {
        if (!open) {
          form.resetFields();
          return;
        }
        if (!editData) {
          setFormCode({ form, type: "shoppingList", field: "code" });
          return;
        }
        form.setFieldsValue(editData);
      }}
      destroyOnClose
      className="full-screen-modal"
    >
      <Form
        layout="vertical"
        className="flex flex-col gap-4 h-full overflow-y-auto scrollbar-hide"
        form={form}
        onFinish={onFinish}
        initialValues={{
          initialStocks: !editData && isSingleStore ? [{ storeId: currentStore?.id }] : undefined,
        }}
      >
        <div className="flex flex-col gap-2">
          <Title content="Thông tin nguyên liệu" />
          <Row gutter={[32, 0]}>
            <Col span={12}>
              <Form.Item
                name="code"
                label={<Label title="Mã nguyên liệu" required />}
                rules={[
                  {
                    required: true,
                    message: "Vui lòng nhập mã nguyên liệu",
                  },
                ]}
                className="w-full z-0"
              >
                <Input
                  placeholder="Nhập mã nguyên liệu"
                  className={`${CLASSNAME.inputHeight} w-full`}
                />
              </Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item
                name="name"
                label={<Label title="Tên nguyên liệu" required />}
                rules={[
                  {
                    required: true,
                    message: "Vui lòng nhập tên nguyên liệu",
                  },
                ]}
              >
                <Input
                  placeholder="Nhập tên nguyên liệu"
                  className={`${CLASSNAME.inputHeight} w-full`}
                />
              </Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item name="baseUnit" hidden />
              <Form.Item
                name="baseUnitId"
                label={<Label title="Đơn vị tính" required />}
                rules={[
                  {
                    required: true,
                    message: "Vui lòng chọn đơn vị tính",
                  },
                ]}
              >
                <AttributeManagerSelect
                  type={AttributeTypeEnum.UNIT}
                  defaultData={baseUnit}
                  onChangeData={(data) => {
                    form.setFieldValue("baseUnit", data);

                    // Xóa đi đơn vị quy đổi trùng với giá trị
                    const extraUnits = formValue?.extraUnits || [];
                    const filtered = extraUnits.filter((u) => u.unitId !== data?.id);
                    form.setFieldValue("extraUnits", filtered);
                    setDefaultExtraUnit(undefined);
                  }}
                />
              </Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item name="defaultCostPerBaseUnit" label={<Label title="Giá nhập" />}>
                <InputMoney
                  notRightAlign
                  placeholder="Nhập giá nhập nguyên liệu"
                  className={`${CLASSNAME.inputHeight} w-full`}
                />
              </Form.Item>
            </Col>

            {isSingleStore && (
              <Col span={12}>
                <Form.Item name={["initialStocks", 0, "storeId"]} hidden />
                <Form.Item
                  name={["initialStocks", 0, "quantity"]}
                  label={<Label title="Tồn ban đầu" />}
                >
                  <InputQuantity
                    placeholder="Nhập tồn ban đầu"
                    className={`${CLASSNAME.inputHeight} w-full`}
                  />
                </Form.Item>
              </Col>
            )}

            <Col span={isSingleStore ? 12 : 24}>
              <Form.Item name="note" label={<Label title="Ghi chú" />}>
                <Input placeholder="Nhập ghi chú" className={`${CLASSNAME.inputHeight} w-full`} />
              </Form.Item>
            </Col>
          </Row>

          <Form.List name="extraUnits">
            {(fields, { add, remove }) => (
              <div className="flex flex-col w-full">
                <div className="flex items-center justify-between my-6">
                  <Title content="Quy đổi đơn vị" />

                  <div className="w-96">
                    <AttributeManagerMultipleSelect
                      type={AttributeTypeEnum.UNIT}
                      defaultData={defaultExtraUnit ? [defaultExtraUnit] : undefined}
                      value={defaultExtraUnit ? [defaultExtraUnit.id] : undefined}
                      onChangeData={(values) => {
                        const data = values && values.length > 0 ? values[0] : undefined;
                        setDefaultExtraUnit(data);
                        if (!data) return;
                        add({ unitId: data.id, unit: data });
                      }}
                      hideOptions={collectShoppingListUnit(formValue)}
                      prefix={<MagnifyingGlassIcon className="w-6 h-6 text-secondary" />}
                      suffixIcon={false}
                      placeholder="Tìm kiếm và chọn ĐVT để thêm đơn vị quy đổi"
                    />
                  </div>
                </div>

                <table>
                  <colgroup>
                    <col className="w-[calc(2%-48px)]" />
                    <col className="w-1/3" />
                    <col className="w-1/3" />
                    <col className="w-12" />
                  </colgroup>
                  <tbody>
                    {fields.map(({ key, name, ...restField }) => {
                      const extraUnit = formValue?.extraUnits?.[name];
                      return (
                        <tr key={key}>
                          <td>
                            <div className="flex h-9 w-full items-center px-3 border rounded-md">
                              <span>1 {extraUnit?.unit?.name || ""}</span>
                            </div>
                          </td>
                          <td>
                            <Form.Item
                              {...restField}
                              name={[name, "conversionRate"]}
                              noStyle
                              rules={[
                                {
                                  required: true,
                                  message: "Vui lòng nhập hệ số quy đổi",
                                },
                              ]}
                            >
                              <InputQuantity
                                prefix={<span className="text-secondary pr-2">=</span>}
                                sunfix={
                                  <span className="text-secondary flex-shrink-0">
                                    {formValue?.baseUnit?.name || ""}
                                  </span>
                                }
                                notRightAlign
                                placeholder="Hệ số quy đổi"
                              />
                            </Form.Item>
                          </td>
                          <td>
                            <Form.Item
                              {...restField}
                              name={[name, "defaultCostPerUnit"]}
                              noStyle
                              rules={[
                                {
                                  required: true,
                                  message: "Vui lòng nhập giá vốn",
                                },
                              ]}
                            >
                              <InputQuantity placeholder="Nhập giá vốn" />
                            </Form.Item>
                          </td>
                          <td>
                            <Button
                              danger
                              onClick={() => {
                                remove(name);
                              }}
                            >
                              <TrashIcon className="w-5 h-5" />
                            </Button>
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

        <div className="flex w-full justify-center mt-auto mb-0">
          <SubmitButton loading={loading} onCancel={handleCancel} />
        </div>
      </Form>
    </Modal>
  );
};
