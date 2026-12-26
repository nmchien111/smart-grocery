import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { Alert, App, Button, Checkbox, DatePicker, Form, InputNumber, Modal, Select, Skeleton } from "antd";
import type { Dayjs } from "dayjs";
import { getData, postData } from "@/shared/api/apiClient";
import { apiEndpoint } from "@/shared/constants/apiEndpoint";
import type { ShoppingListItem } from "../shoppingList.model";

type Batch = {
  quantity: number;
  location: "FRIDGE" | "FREEZER" | "PANTRY";
  expiryDate?: Dayjs | null;
};

type FormValues = {
  confirmUnpurchased: boolean;
  items: { itemId: string; batches: Batch[] }[];
};

type Props = {
  listId: string;
  userId: string;
  householdId: string;
  onClose: () => void;
};

export function CompleteShoppingListModal({ listId, userId, householdId, onClose }: Props) {
  const [saving, setSaving] = useState(false);
  const itemsQuery = useQuery({
    queryKey: ["shoppingListCompletion", userId, householdId, listId],
    queryFn: async () => {
      const all: ShoppingListItem[] = [];
      let page = 1;
      let totalPages = 1;
      do {
        const response = await getData<ShoppingListItem[]>(apiEndpoint.shoppingList.items(listId), {
          page, size: 100,
        });
        if (!Array.isArray(response.data) || !response.pagination) {
          throw new Error("Không thể đọc danh sách món");
        }
        all.push(...response.data);
        totalPages = response.pagination.totalPages;
        page += 1;
      } while (page <= totalPages);
      return all;
    },
  });

  return (
    <Modal title="Hoàn thành và nhập kho" open onCancel={onClose} closable={!saving} maskClosable={!saving} keyboard={!saving} footer={null} destroyOnClose>
      {itemsQuery.isLoading ? <Skeleton active /> : itemsQuery.isError ? (
        <Alert
          type="error"
          showIcon
          message="Không thể tải các món trong danh sách"
          action={<Button onClick={() => itemsQuery.refetch()}>Thử lại</Button>}
        />
      ) : itemsQuery.data ? (
        <CompletionForm listId={listId} items={itemsQuery.data} onClose={onClose} onPendingChange={setSaving} />
      ) : null}
    </Modal>
  );
}

function CompletionForm({ listId, items, onClose, onPendingChange }: { listId: string; items: ShoppingListItem[]; onClose: () => void; onPendingChange: (pending: boolean) => void }) {
  const [form] = Form.useForm<FormValues>();
  const queryClient = useQueryClient();
  const { message } = App.useApp();
  const purchased = items.filter((item) => item.isPurchased);
  const unpurchasedCount = items.length - purchased.length;

  const complete = useMutation({
    onMutate: () => onPendingChange(true),
    mutationFn: (values: FormValues) =>
      postData(`${apiEndpoint.shoppingList.base}/${encodeURIComponent(listId)}/complete`, {
        confirmUnpurchased: values.confirmUnpurchased ?? false,
        items: values.items.map((item) => ({
          itemId: item.itemId,
          batches: item.batches.map((batch) => ({
            quantity: batch.quantity,
            location: batch.location,
            expiryDate: batch.expiryDate ? batch.expiryDate.format("YYYY-MM-DD") : null,
          })),
        })),
      }),
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ["shoppingLists"] }),
        queryClient.invalidateQueries({ queryKey: ["shoppingListItems", { listId }] }),
        queryClient.invalidateQueries({ queryKey: ["fridgeItems"] }),
        queryClient.invalidateQueries({ queryKey: ["shoppingListCompletion"] }),
      ]);
      message.success("Đã hoàn thành danh sách và nhập kho");
      onClose();
    },
    onSettled: () => onPendingChange(false),
  });

  const errorMessage =
    complete.error && typeof complete.error === "object" && "message" in complete.error &&
    typeof complete.error.message === "string" ? complete.error.message : "Vui lòng thử lại.";

  const handleFinish = (values: FormValues) => {
    for (const [index, item] of values.items.entries()) {
      const source = purchased.find((entry) => entry.id === item.itemId);
      const sum = item.batches.reduce((total, batch) => total + Math.round(batch.quantity * 100), 0);
      if (!source || sum !== Math.round(Number(source.quantity) * 100)) {
        form.setFields([{ name: ["items", index, "batches"], errors: ["Tổng các lô phải bằng số lượng đã mua"] }]);
        return;
      }
    }
    complete.mutate(values);
  };

  return (
    <Form<FormValues>
      form={form}
      layout="vertical"
      initialValues={{
        confirmUnpurchased: false,
        items: purchased.map((item) => ({
          itemId: item.id,
          batches: [{ quantity: Number(item.quantity), location: "FRIDGE", expiryDate: null }],
        })),
      }}
      onFinish={handleFinish}
      className="max-h-[70vh] overflow-y-auto"
    >
      {unpurchasedCount > 0 && (
        <Form.Item
          name="confirmUnpurchased"
          valuePropName="checked"
          rules={[{ validator: (_, value) => value ? Promise.resolve() : Promise.reject(new Error("Vui lòng xác nhận")) }]}
        >
          <Checkbox>Còn {unpurchasedCount} món chưa mua. Tôi vẫn muốn hoàn thành.</Checkbox>
        </Form.Item>
      )}
      {purchased.length === 0 && <Alert type="info" message="Không có món đã mua để nhập kho." className="mb-4" />}
      <Form.List name="items">
        {(itemFields) => itemFields.map((field, index) => {
          const item = purchased[index];
          return (
            <section key={field.key} className="mb-4 rounded-lg border border-slate-200 p-3 dark:border-slate-700">
              <Form.Item name={[field.name, "itemId"]} hidden><input /></Form.Item>
              <div className="mb-2 font-semibold">{item.ingredient?.name || "Nguyên liệu"} — {item.quantity} {item.unit?.name}</div>
              <Form.List name={[field.name, "batches"]}>
                {(fields, { add, remove }, { errors }) => (
                  <>
                    {fields.map((batch, batchIndex) => (
                      <div key={batch.key} className="mb-3 rounded border border-slate-200 p-2 dark:border-slate-700">
                        <div className="flex items-center justify-between">
                          <span>Lô {batchIndex + 1}</span>
                          <Button type="text" danger disabled={fields.length === 1} onClick={() => remove(batch.name)}>Xóa lô</Button>
                        </div>
                        <Form.Item name={[batch.name, "quantity"]} label="Số lượng" rules={[{ required: true, type: "number", min: 0.01, max: 99999999.99, message: "Nhập số lượng hợp lệ" }]}>
                          <InputNumber min={0.01} max={99999999.99} precision={2} className="w-full" />
                        </Form.Item>
                        <Form.Item name={[batch.name, "location"]} label="Vị trí" rules={[{ required: true, message: "Chọn vị trí" }]}>
                          <Select options={[{ value: "FRIDGE", label: "Ngăn mát" }, { value: "FREEZER", label: "Ngăn đông" }, { value: "PANTRY", label: "Tủ khô" }]} />
                        </Form.Item>
                        <Form.Item name={[batch.name, "expiryDate"]} label="Hạn dùng (tùy chọn)">
                          <DatePicker format="DD/MM/YYYY" className="w-full" />
                        </Form.Item>
                      </div>
                    ))}
                    <Form.ErrorList errors={errors} />
                    <Button onClick={() => add({ location: "FRIDGE", expiryDate: null })}>Thêm lô</Button>
                  </>
                )}
              </Form.List>
            </section>
          );
        })}
      </Form.List>
      {complete.isError && <Alert type="error" showIcon message="Không thể hoàn thành" description={errorMessage} className="mb-4" />}
      <div className="flex justify-end gap-2">
        <Button onClick={onClose} disabled={complete.isPending}>Hủy</Button>
        <Button type="primary" htmlType="submit" loading={complete.isPending}>Hoàn thành và nhập kho</Button>
      </div>
    </Form>
  );
}
