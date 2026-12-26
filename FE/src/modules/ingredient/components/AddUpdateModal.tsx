import React, { useEffect } from "react";
import { Alert, Button, Col, Form, Input, InputNumber, Modal, Row } from "antd";
import { PlusOutlined, DeleteOutlined } from "@ant-design/icons";
import { AttributeManagerSelect } from "@/modules/attribute";
import { AddUpdateModalProps } from "@/shared/interfaces/common";
import { AttributeTypeEnum } from "@/shared/constants/enum";
import { randomId } from "@/shared/utils/common.util";
import { setFormErrors } from "@/shared/utils/form.util";
import SubmitButton from "@/shared/components/button/SubmitButton";
import Title from "@/shared/components/display/Title";
import { Ingredient } from "../ingredient.model";

export const AddUpdateIngredientModal: React.FC<AddUpdateModalProps<Ingredient>> = ({
  open,
  editData,
  loading,
  errors,
  onAdd,
  onEdit,
  onClose,
}) => {
  const [form] = Form.useForm<Ingredient>();
  const baseUnit = Form.useWatch("baseUnit", form);
  const category = Form.useWatch("category", form);
  const units = Form.useWatch("units", form) || [];

  useEffect(() => {
    if (errors) setFormErrors(form, errors);
  }, [errors, form]);

  const handleCancel = () => {
    onClose();
    form.resetFields();
  };

  const handleFinish = (values: Ingredient) => {
    const id = editData?.id || randomId();
    const payload = {
      ...values,
      id,
      units: (values.units || []).map(({ id: unitId, unitId: attributeId, conversionRate }) => ({
        ...(unitId ? { id: unitId } : {}),
        unitId: attributeId,
        conversionRate,
      })),
    };
    if (editData) onEdit?.(payload);
    else onAdd?.(payload);
  };

  return (
    <Modal
      title={editData ? "Chỉnh sửa nguyên liệu" : "Thêm nguyên liệu"}
      open={open}
      onCancel={handleCancel}
      footer={null}
      maskClosable={false}
      centered
      width={720}
      style={{ maxWidth: "calc(100vw - 32px)" }}
      afterOpenChange={(isOpen) => {
        form.resetFields();
        if (isOpen && editData) form.setFieldsValue(editData);
      }}
      destroyOnClose
    >
      <Form
        layout="vertical"
        className="flex max-h-[70vh] flex-col gap-5 overflow-y-auto px-1"
        form={form}
        onFinish={handleFinish}
      >
        <section className="rounded-xl border border-slate-200 p-4 dark:border-slate-700 sm:p-5">
          <Title content="Thông tin nguyên liệu" />
          <Row gutter={[16, 0]} className="mt-4">
            <Col xs={24} sm={12}>
              <Form.Item
                name="name"
                label="Tên nguyên liệu"
                rules={[
                  { required: true, whitespace: true, message: "Vui lòng nhập tên nguyên liệu" },
                  { max: 150, message: "Tên nguyên liệu tối đa 150 ký tự" },
                ]}
              >
                <Input placeholder="Ví dụ: Trứng gà" maxLength={150} className="h-9" />
              </Form.Item>
            </Col>
            <Col xs={24} sm={12}>
              <Form.Item name="baseUnit" hidden />
              <Form.Item
                name="baseUnitId"
                label="Đơn vị cơ sở"
                extra={editData ? "Đơn vị cơ sở không thể thay đổi sau khi tạo." : undefined}
                rules={[
                  { required: true, message: "Vui lòng chọn đơn vị cơ sở" },
                  {
                    validator: (_, value) =>
                      units.some((unit) => unit?.unitId === value)
                        ? Promise.reject(new Error("Đơn vị cơ sở không được trùng đơn vị quy đổi"))
                        : Promise.resolve(),
                  },
                ]}
              >
                <AttributeManagerSelect
                  type={AttributeTypeEnum.UNIT}
                  defaultData={baseUnit}
                  disabled={!!editData}
                  onChangeData={(data) => form.setFieldValue("baseUnit", data)}
                />
              </Form.Item>
            </Col>
            <Col xs={24} sm={12}>
              <Form.Item name="category" hidden />
              <Form.Item name="categoryId" label="Danh mục">
                <AttributeManagerSelect
                  type={AttributeTypeEnum.PRODUCT_CATEGORY}
                  defaultData={category}
                  onChangeData={(data) => form.setFieldValue("category", data)}
                />
              </Form.Item>
            </Col>
            <Col xs={24} sm={12}>
              <Form.Item name="defaultShelfLifeDays" label="Hạn dùng tham khảo (ngày)">
                <InputNumber min={0} precision={0} className="h-9 w-full" placeholder="Ví dụ: 7" />
              </Form.Item>
            </Col>
            <Col xs={24}>
              <Form.Item name="storageTip" label="Hướng dẫn bảo quản">
                <Input.TextArea rows={3} placeholder="Ví dụ: Bảo quản lạnh trong hộp kín" />
              </Form.Item>
            </Col>
            <Col xs={24}>
              <Form.Item name="note" label="Ghi chú" className="mb-0">
                <Input.TextArea rows={2} placeholder="Ghi chú thêm về nguyên liệu" />
              </Form.Item>
            </Col>
          </Row>
        </section>

        <section className="rounded-xl border border-slate-200 p-4 dark:border-slate-700 sm:p-5">
          <Form.List name="units">
            {(fields, { add, remove }) => (
              <div className="flex flex-col gap-4">
                <Title content="Quy đổi đơn vị" />
                <Alert
                  type="info"
                  showIcon
                  message="Nhập số đơn vị cơ sở tương ứng với 1 đơn vị quy đổi. Quy đổi đã sử dụng không thể sửa hoặc xóa."
                />
                {fields.map(({ key, name, ...field }) => (
                  <div key={key} className="rounded-lg border border-slate-200 p-3 dark:border-slate-700">
                    <Form.Item {...field} name={[name, "id"]} hidden />
                    <Form.Item {...field} name={[name, "unit"]} hidden />
                    <Row gutter={[16, 0]} align="bottom">
                      <Col xs={24} sm={10}>
                        <Form.Item
                          {...field}
                          name={[name, "unitId"]}
                          label="Đơn vị quy đổi"
                          rules={[{ required: true, message: "Vui lòng chọn đơn vị" }]}
                        >
                          <AttributeManagerSelect
                            type={AttributeTypeEnum.UNIT}
                            defaultData={units[name]?.unit}
                            disabled={!!units[name]?.id}
                            hideOptions={[
                              ...(baseUnit ? [baseUnit] : []),
                              ...units.flatMap((unit, index) =>
                                index !== name && unit?.unit ? [unit.unit] : [],
                              ),
                            ]}
                            onChangeData={(data) => form.setFieldValue(["units", name, "unit"], data)}
                          />
                        </Form.Item>
                      </Col>
                      <Col xs={19} sm={11}>
                        <Form.Item
                          {...field}
                          name={[name, "conversionRate"]}
                          label={`Số lượng (${baseUnit?.name || "đơn vị cơ sở"})`}
                          rules={[
                            { required: true, message: "Vui lòng nhập hệ số quy đổi" },
                            {
                              validator: (_, value) =>
                                typeof value === "string" &&
                                /^(?:0|[1-9]\d{0,11})(?:\.\d{1,6})?$/.test(value) &&
                                Number(value) > 0
                                  ? Promise.resolve()
                                  : Promise.reject(new Error("Nhập số dương, tối đa 6 chữ số thập phân")),
                            },
                          ]}
                        >
                          <InputNumber stringMode min="0" className="h-9 w-full" placeholder="Ví dụ: 10" />
                        </Form.Item>
                      </Col>
                      <Col xs={5} sm={3}>
                        <Form.Item>
                          <Button
                            danger
                            icon={<DeleteOutlined />}
                            aria-label="Xóa đơn vị quy đổi"
                            onClick={() => remove(name)}
                          />
                        </Form.Item>
                      </Col>
                    </Row>
                  </div>
                ))}
                <Button type="dashed" icon={<PlusOutlined />} onClick={() => add()} block>
                  Thêm đơn vị quy đổi
                </Button>
              </div>
            )}
          </Form.List>
        </section>
        <div className="flex justify-end border-t border-slate-200 pt-4 dark:border-slate-700">
          <SubmitButton loading={loading} onCancel={handleCancel} />
        </div>
      </Form>
    </Modal>
  );
};
