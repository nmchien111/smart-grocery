import React, { useEffect } from "react";
import { Input, Modal, Form, Row, Col, Radio, Space } from "antd";
import { FormProps } from "antd/lib";
import { AddUpdateModalProps } from "@/shared/interfaces/common";
import { Table } from "../table.model";
import { randomId } from "@/shared/utils/common.util";
import { setFormErrors } from "@/shared/utils/form.util";
import { parseFormDataDates } from "@/shared/utils/date.util";
import Label from "@/shared/components/display/Label";
import SubmitButton from "@/shared/components/button/SubmitButton";
import { CLASSNAME } from "@/shared/constants/ui";
import { TableShapeEnum, TableTypeEnum, tableTypeMap } from "@/shared/constants/enum";
import { TablePreview, TableShape } from "./Shape";

export const AddUpdateTableModal: React.FC<AddUpdateModalProps<Table>> = ({
  open,
  editData,
  loading,
  errors,
  onAdd,
  onEdit,
  onClose,
}) => {
  const [form] = Form.useForm();
  const id = editData?.id || randomId();

  const name = Form.useWatch("name", form);
  const type = Form.useWatch("type", form);
  const shape = Form.useWatch("shape", form);

  useEffect(() => {
    if (!errors) return;
    setFormErrors(form, errors);
  }, [errors, form]);

  const onFinish: FormProps<Table>["onFinish"] = async (values: Table) => {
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
      title={editData ? "Chỉnh sửa thông tin bàn" : "Thêm bàn"}
      open={open}
      onCancel={handleCancel}
      footer={null}
      maskClosable={false}
      centered
      width={"900px"}
      afterOpenChange={(open) => {
        if (!open) {
          form.resetFields();
          return;
        }
        if (!editData) return;

        const formattedData = parseFormDataDates(editData);
        form.setFieldsValue(formattedData);
      }}
      destroyOnClose
    >
      <Form
        layout="vertical"
        className="flex flex-col"
        form={form}
        onFinish={onFinish}
        initialValues={{
          type: TableTypeEnum.SMALL,
          shape: TableShapeEnum.SQUARE,
        }}
      >
        <div className="flex gap-12 h-80">
          {/* Info */}
          <div className="flex flex-col gap-2 w-[480px]">
            <Form.Item
              name="name"
              label={<Label title="Tên bàn" required />}
              rules={[
                {
                  required: true,
                  message: "Vui lòng nhập tên bàn",
                },
              ]}
            >
              <Input placeholder="Nhập tên bàn" className={`${CLASSNAME.inputHeight} w-full`} />
            </Form.Item>

            <div className="w-full border-b mb-4"></div>

            <Row gutter={64}>
              <Col span={12}>
                <Form.Item
                  name="type"
                  label={<Label title="Loại bàn" required />}
                  className="w-full"
                >
                  <Radio.Group className="w-full">
                    <Space direction="vertical" className="w-full" size={10}>
                      {Object.entries(TableTypeEnum).map(([key, value]) => (
                        <Radio.Button key={key} value={value} className="w-full h-10 text-center">
                          <div className="flex items-center justify-center h-full">
                            {tableTypeMap[value] || value}
                          </div>
                        </Radio.Button>
                      ))}
                    </Space>
                  </Radio.Group>
                </Form.Item>
              </Col>
              <Col span={12}>
                <Form.Item name="shape" label={<Label title="Kiểu dáng" required />}>
                  <Radio.Group className="w-full">
                    <Space direction="vertical" className="w-full" size={10}>
                      {Object.entries(TableShapeEnum).map(([key, value]) => (
                        <Radio.Button key={key} value={value} className="w-full h-10 text-center">
                          <div className="flex items-center justify-center h-full">
                            <TableShape shape={value} />
                          </div>
                        </Radio.Button>
                      ))}
                    </Space>
                  </Radio.Group>
                </Form.Item>
              </Col>
            </Row>
          </div>

          <div className="h-full border-l pb-5"></div>

          {/* Shape */}
          <div className="flex-1">
            <TablePreview type={type} shape={shape} name={name} preview />
          </div>
        </div>

        <div className="flex w-full justify-center mt-4">
          <SubmitButton loading={loading} onCancel={handleCancel} />
        </div>
      </Form>
    </Modal>
  );
};
