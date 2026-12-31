import React, { useEffect, useState } from "react";
import { RecipeImageInput } from "./RecipeImageInput";
import { Alert, Button, Checkbox, Col, Form, Input, InputNumber, Modal, Row, Select, Spin } from "antd";
import type { FormInstance } from "antd";
import { DeleteOutlined, PlusOutlined } from "@ant-design/icons";
import { useQuery } from "@tanstack/react-query";
import { IngredientSelect } from "@/modules/ingredient/components/IngredientSelect";
import type { Ingredient } from "@/modules/ingredient/ingredient.model";
import { getData } from "@/shared/api/apiClient";
import { apiEndpoint } from "@/shared/constants/apiEndpoint";
import { useGlobalData } from "@/shared/hooks/useGlobalData";
import type { AddUpdateModalProps } from "@/shared/interfaces/common";
import SubmitButton from "@/shared/components/button/SubmitButton";
import { randomId } from "@/shared/utils/common.util";
import { setFormErrors } from "@/shared/utils/form.util";
import { getSteps, type Recipe, type RecipeIngredient } from "../recipe.model";
import { RecipeStepsInput } from "./RecipeStepsInput";

type RecipeFormValues = Pick<
  Recipe,
  "code" | "name" | "description" | "instructions" | "prepTimeMinutes" |
  "cookTimeMinutes" | "servings" | "imageUrl" | "isPopular"
>;
export type RecipeForm = RecipeFormValues & {
  ingredients: Array<RecipeIngredient & { aiName?: string; aiUnit?: string }>;
};

type RecipeModalProps = Omit<AddUpdateModalProps<Recipe>, "onAdd"> & {
  onAdd?: (data: Partial<Recipe>) => void;
};

export const AddUpdateRecipeModal: React.FC<RecipeModalProps> = ({
  open,
  editData,
  loading,
  errors,
  onAdd,
  onEdit,
  onClose,
}) => {
  const [form] = Form.useForm<RecipeForm>();
  const [uploading, setUploading] = useState(false);

  useEffect(() => {
    if (errors) setFormErrors(form, errors);
  }, [errors, form]);

  const handleCancel = () => {
    onClose();
    form.resetFields();
  };

  const handleFinish = (values: RecipeForm) => {
    const data = {
      ...values,
      code: values.code.trim(),
      name: values.name.trim(),
      instructions: getSteps(values.instructions).join("\n"),
      description: values.description?.trim() || null,
      imageUrl: values.imageUrl?.trim() || null,
      ingredients: values.ingredients.map(({ id, ingredientId, unitId, quantity, note, isOptional }) => ({
        ...(id ? { id } : {}),
        ingredientId,
        unitId,
        quantity: Number(quantity),
        isOptional: Boolean(isOptional),
        note: note?.trim() || null,
      })),
    };
    if (editData) {
      onEdit?.({ ...data, id: editData.id });
    } else {
      const id = randomId();
      onAdd?.({ ...data, id, tempId: id });
    }
  };

  return (
    <Modal
      title={editData ? "Chỉnh sửa công thức" : "Thêm công thức"}
      open={open}
      onCancel={handleCancel}
      footer={null}
      maskClosable={false}
      centered
      width={720}
      style={{ maxWidth: "calc(100vw - 32px)" }}
      afterOpenChange={(isOpen) => {
        form.resetFields();
        if (isOpen && editData) form.setFieldsValue({
          ...editData,
          instructions: getSteps(editData.instructions ?? "").join("\n"),
          ingredients: (editData.ingredients ?? []).map((item) => ({
            ...item,
            quantity: Number(item.quantity),
          })),
        });
      }}
      destroyOnClose
    >
      <Form
        layout="vertical"
        className="flex max-h-[70vh] flex-col overflow-y-auto px-1"
        form={form}
        onFinish={handleFinish}
        initialValues={{ servings: 1, isPopular: false, ingredients: [{}] }}
      >
        <Row gutter={[16, 0]}>
          <Col xs={24} sm={12}>
            <Form.Item name="code" label="Mã công thức" rules={[{ required: true, whitespace: true, message: "Vui lòng nhập mã công thức" }, { max: 200 }]}>
              <Input maxLength={200} />
            </Form.Item>
          </Col>
          <Col xs={24} sm={12}>
            <Form.Item name="name" label="Tên công thức" rules={[{ required: true, whitespace: true, message: "Vui lòng nhập tên công thức" }, { max: 200 }]}>
              <Input maxLength={200} />
            </Form.Item>
          </Col>
          <Col xs={24}>
            <Form.Item name="description" label="Mô tả">
              <Input.TextArea rows={2} />
            </Form.Item>
          </Col>
          <Col xs={24}>
            <Form.Item name="instructions" label="Hướng dẫn chế biến" rules={[{ required: true, whitespace: true, message: "Vui lòng nhập hướng dẫn chế biến" }]}>
              <RecipeStepsInput />
            </Form.Item>
          </Col>
          <Col xs={24} sm={8}>
            <Form.Item name="prepTimeMinutes" label="Sơ chế (phút)">
              <InputNumber min={0} precision={0} className="w-full" />
            </Form.Item>
          </Col>
          <Col xs={24} sm={8}>
            <Form.Item name="cookTimeMinutes" label="Nấu (phút)">
              <InputNumber min={0} precision={0} className="w-full" />
            </Form.Item>
          </Col>
          <Col xs={24} sm={8}>
            <Form.Item name="servings" label="Số khẩu phần" rules={[{ required: true, type: "number", min: 1, message: "Số khẩu phần phải lớn hơn 0" }]}>
              <InputNumber min={1} precision={0} className="w-full" />
            </Form.Item>
          </Col>
          <Col xs={24}>
            <Form.Item name="imageUrl" label="Ảnh món ăn" rules={[{ max: 500 }]}>
              <RecipeImageInput onUploadingChange={setUploading} />
            </Form.Item>
          </Col>
          <Col xs={24}>
            <Form.Item name="isPopular" valuePropName="checked">
              <Checkbox>Món phổ biến</Checkbox>
            </Form.Item>
          </Col>
        </Row>
        <Form.List
          name="ingredients"
          rules={[{
            validator: async (_, ingredients: RecipeIngredient[] | undefined) => {
              if (!ingredients?.length) throw new Error("Công thức phải có ít nhất một nguyên liệu");
            },
          }]}
        >
          {(fields, { add, remove }, { errors: listErrors }) => (
            <section className="mb-4 space-y-3">
              <h3 className="font-semibold">Nguyên liệu</h3>
              {fields.map(({ key, name, ...field }) => (
                <RecipeIngredientRow key={key} index={name} field={field} form={form} onRemove={() => remove(name)} />
              ))}
              <Form.ErrorList errors={listErrors} />
              <Button type="dashed" icon={<PlusOutlined />} onClick={() => add()} block>
                Thêm nguyên liệu
              </Button>
            </section>
          )}
        </Form.List>
        <div className="flex justify-center">
          <SubmitButton loading={loading || uploading} onCancel={handleCancel} />
        </div>
      </Form>
    </Modal>
  );
};

export function RecipeIngredientRow({
  index,
  field,
  form,
  onRemove,
  disabled,
}: {
  index: number;
  field: { fieldKey?: number };
  form: FormInstance<RecipeForm>;
  onRemove: () => void;
  disabled?: boolean;
}) {
  const { info } = useGlobalData();
  const ingredientId = Form.useWatch(["ingredients", index, "ingredientId"], form);
  const ingredientQuery = useQuery({
    queryKey: ["recipe-ingredient", info?.id, ingredientId],
    enabled: !!info?.id && !!ingredientId,
    queryFn: async () => {
      if (!ingredientId) throw new Error("Thiếu nguyên liệu");
      const response = await getData<Ingredient>(`${apiEndpoint.ingredient.base}/${encodeURIComponent(ingredientId)}`);
      if (!response.data) throw new Error("Không thể tải thông tin nguyên liệu");
      return response.data;
    },
  });
  const ingredient = ingredientQuery.data;
  const unitOptions = [
    ...(ingredient?.baseUnitId && ingredient.baseUnit
      ? [{ value: ingredient.baseUnitId, label: ingredient.baseUnit.name }]
      : []),
    ...(ingredient?.units ?? []).flatMap((conversion) =>
      conversion.unit ? [{ value: conversion.unitId, label: conversion.unit.name }] : [],
    ),
  ];

  return (
    <div className="rounded-lg border border-slate-200 p-3 dark:border-slate-700">
      <Form.Item {...field} name={[index, "id"]} hidden />
      <Row gutter={[12, 0]} align="bottom">
        <Col xs={24} sm={9}>
          <Form.Item {...field} name={[index, "ingredientId"]} label="Nguyên liệu"
            rules={[{ required: true, message: "Vui lòng chọn nguyên liệu" }]}>
            <IngredientSelect
              defaultData={ingredient}
              onChange={() => form.setFieldValue(["ingredients", index, "unitId"], undefined)}
            />
          </Form.Item>
        </Col>
        <Col xs={12} sm={6}>
          <Form.Item {...field} name={[index, "unitId"]} label="Đơn vị"
            rules={[
              { required: true, message: "Vui lòng chọn đơn vị" },
              { validator: async (_, value: string | null) => {
                if (value && (!ingredientQuery.isSuccess || !unitOptions.some((option) => option.value === value))) {
                  throw new Error("Đơn vị chưa được xác minh cho nguyên liệu");
                }
              } },
            ]}>
            <Select placeholder="Chọn đơn vị" options={unitOptions} disabled={disabled || !ingredientQuery.isSuccess} />
          </Form.Item>
        </Col>
        <Col xs={12} sm={6}>
          <Form.Item {...field} name={[index, "quantity"]} label="Số lượng"
            rules={[{ required: true, type: "number", min: 0.01, max: 99999999.99, message: "Nhập số lượng hợp lệ" }]}>
            <InputNumber min={0.01} max={99999999.99} precision={2} className="w-full" />
          </Form.Item>
        </Col>
        <Col xs={24} sm={3}>
          <Form.Item>
            <Button danger icon={<DeleteOutlined />} aria-label="Xóa nguyên liệu" onClick={onRemove} />
          </Form.Item>
        </Col>
        <Col xs={24}>
          <Form.Item {...field} name={[index, "isOptional"]} valuePropName="checked">
            <Checkbox disabled={disabled}>Nguyên liệu tùy chọn</Checkbox>
          </Form.Item>
        </Col>
        <Col xs={24}>
          <Form.Item {...field} name={[index, "note"]} label="Ghi chú">
            <Input placeholder="Ví dụ: cắt nhỏ" />
          </Form.Item>
        </Col>
      </Row>
      {ingredientId && ingredientQuery.isFetching && <Spin size="small" />}
      {ingredientQuery.isError && (
        <Alert type="error" showIcon message="Không thể tải đơn vị của nguyên liệu"
          action={<Button onClick={() => void ingredientQuery.refetch()}>Thử lại</Button>} />
      )}
    </div>
  );
}
