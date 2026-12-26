import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Alert, App, Button, Form, InputNumber, Modal, Select, Spin } from "antd";
import { IngredientSelect } from "@/modules/ingredient/components/IngredientSelect";
import type { Ingredient } from "@/modules/ingredient/ingredient.model";
import { getData, postData, putData } from "@/shared/api/apiClient";
import { apiEndpoint } from "@/shared/constants/apiEndpoint";
import type { ShoppingListItem } from "../shoppingList.model";

type FormValues = {
  ingredientId: string;
  unitId: string;
  quantity: number;
  totalPrice?: number | null;
};

type Props = {
  open: boolean;
  listId: string;
  userId: string;
  item?: ShoppingListItem | null;
  onClose: () => void;
};

export function AddShoppingListItemModal({ open, listId, userId, item, onClose }: Props) {
  const [form] = Form.useForm<FormValues>();
  const ingredientId = Form.useWatch("ingredientId", form);
  const queryClient = useQueryClient();
  const { message } = App.useApp();

  const ingredientQuery = useQuery({
    queryKey: ["shoppingListItemIngredient", userId, ingredientId],
    enabled: open && !!ingredientId,
    queryFn: async () => {
      if (!ingredientId) throw new Error("Thiếu nguyên liệu");
      const response = await getData<Ingredient>(
        `${apiEndpoint.ingredient.base}/${encodeURIComponent(ingredientId)}`,
      );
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

  const saveItem = useMutation({
    mutationFn: (values: FormValues) => {
      const payload = {
        ingredientId: values.ingredientId,
        unitId: values.unitId,
        quantity: values.quantity,
        ...(values.totalPrice != null ? { totalPrice: values.totalPrice } : {}),
      };
      return item
        ? putData<ShoppingListItem>(
            `${apiEndpoint.shoppingList.items(listId)}/${encodeURIComponent(item.id)}`,
            payload,
          )
        : postData<ShoppingListItem>(apiEndpoint.shoppingList.items(listId), payload);
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({
        queryKey: ["shoppingListItems", { listId }],
      });
      form.resetFields();
      onClose();
      message.success(item ? "Đã cập nhật món" : "Đã thêm món vào danh sách");
    },
  });

  const saveErrorMessage =
    saveItem.error &&
    typeof saveItem.error === "object" &&
    "message" in saveItem.error &&
    typeof saveItem.error.message === "string"
      ? saveItem.error.message
      : "Vui lòng kiểm tra dữ liệu và thử lại.";

  const handleCancel = () => {
    if (saveItem.isPending) return;
    form.resetFields();
    saveItem.reset();
    onClose();
  };

  return (
    <Modal
      title={item ? "Sửa món" : "Thêm món vào danh sách"}
      open={open}
      onCancel={handleCancel}
      footer={null}
      maskClosable={!saveItem.isPending}
      closable={!saveItem.isPending}
      centered
      destroyOnClose
    >
      <Form<FormValues>
        form={form}
        layout="vertical"
        initialValues={
          item
            ? {
                ingredientId: item.ingredientId,
                unitId: item.unitId,
                quantity: Number(item.quantity),
                totalPrice: Number(item.totalPrice),
              }
            : undefined
        }
        onFinish={(values) => saveItem.mutate(values)}
        onValuesChange={(changed) => {
          if ("ingredientId" in changed) form.setFieldValue("unitId", undefined);
        }}
      >
        <Form.Item
          name="ingredientId"
          label="Nguyên liệu"
          rules={[{ required: true, message: "Vui lòng chọn nguyên liệu" }]}
        >
          <IngredientSelect defaultData={ingredient} />
        </Form.Item>

        {ingredientQuery.isError && (
          <Alert
            type="error"
            showIcon
            message="Không thể tải đơn vị của nguyên liệu"
            action={<Button onClick={() => ingredientQuery.refetch()}>Thử lại</Button>}
            className="mb-4"
          />
        )}
        {ingredientId && ingredientQuery.isFetching && <Spin size="small" />}
        {ingredientId && ingredientQuery.isSuccess && unitOptions.length === 0 && (
          <Alert type="warning" showIcon message="Nguyên liệu chưa có đơn vị hợp lệ" className="mb-4" />
        )}

        <Form.Item
          name="unitId"
          label="Đơn vị"
          rules={[{ required: true, message: "Vui lòng chọn đơn vị" }]}
        >
          <Select
            placeholder="Chọn đơn vị"
            options={unitOptions}
            disabled={!ingredientId || !ingredientQuery.isSuccess || unitOptions.length === 0}
          />
        </Form.Item>

        <Form.Item
          name="quantity"
          label="Số lượng"
          rules={[
            { required: true, type: "number", min: 0.01, max: 99999999.99, message: "Nhập số lượng từ 0,01 đến 99.999.999,99" },
          ]}
        >
          <InputNumber min={0.01} max={99999999.99} precision={2} className="w-full" />
        </Form.Item>

        <Form.Item
          name="totalPrice"
          label={item ? "Tổng giá tiền" : "Tổng giá tiền (tùy chọn)"}
          rules={[
            { required: !!item, type: "number", min: 0, max: 9999999999999.99, message: "Giá tiền không hợp lệ" },
          ]}
        >
          <InputNumber min={0} max={9999999999999.99} precision={2} className="w-full" />
        </Form.Item>

        {saveItem.isError && (
          <Alert type="error" showIcon message={item ? "Không thể sửa món" : "Không thể thêm món"} description={saveErrorMessage} className="mb-4" />
        )}

        <div className="flex justify-end gap-2">
          <Button onClick={handleCancel} disabled={saveItem.isPending}>Hủy</Button>
          <Button
            type="primary"
            htmlType="submit"
            loading={saveItem.isPending}
            disabled={!ingredientQuery.isSuccess || unitOptions.length === 0}
          >
            {item ? "Lưu thay đổi" : "Thêm món"}
          </Button>
        </div>
      </Form>
    </Modal>
  );
}
