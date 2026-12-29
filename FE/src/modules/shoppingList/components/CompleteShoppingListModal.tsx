import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { Alert, App, Button, Checkbox, DatePicker, Form, InputNumber, Modal, Select, Skeleton } from "antd";
import type { Dayjs } from "dayjs";
import { getData } from "@/shared/api/apiClient";
import { apiEndpoint } from "@/shared/constants/apiEndpoint";
import type { ShoppingListItem } from "../shoppingList.model";
import { useCompleteShoppingList } from "../shoppingList.store";

type Batch = {
  quantity: number;
  price: number;
  location: "FRIDGE" | "FREEZER" | "PANTRY";
  expiryDate?: Dayjs | null;
};

type FormValues = {
  confirmUnpurchased: boolean;
  confirmZeroPrice: boolean;
  items: { itemId: string; batches: Batch[] }[];
};

const toCents = (value: unknown) => Math.round((Number(value) || 0) * 100);
const formatMoney = (cents: number) => `${(cents / 100).toLocaleString("vi-VN")} đ`;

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
    refetchOnMount: "always",
    refetchOnWindowFocus: false,
    refetchOnReconnect: false,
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
      {itemsQuery.isFetching ? <Skeleton active /> : itemsQuery.isError ? (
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
  const { message } = App.useApp();
  const purchased = items.filter((item) => item.isPurchased);
  const unpurchasedCount = items.length - purchased.length;
  const invalidPrices = purchased.filter((item) =>
    (typeof item.totalPrice !== "number" &&
      (typeof item.totalPrice !== "string" || item.totalPrice.trim() === "")) ||
    !Number.isFinite(Number(item.totalPrice)) || Number(item.totalPrice) < 0,
  );
  const zeroPriceItems = purchased.filter((item) =>
    (typeof item.totalPrice === "number" ||
      (typeof item.totalPrice === "string" && item.totalPrice.trim() !== "")) &&
    Number(item.totalPrice) === 0,
  );

  const complete = useCompleteShoppingList(listId);

  const errorMessage =
    complete.error && typeof complete.error === "object" && "message" in complete.error &&
    typeof complete.error.message === "string" ? complete.error.message : "Vui lòng thử lại.";

  return (
    <Form<FormValues>
      form={form}
      layout="vertical"
      initialValues={{
        confirmUnpurchased: false,
        confirmZeroPrice: false,
        items: purchased.map((item) => ({
          itemId: item.id,
          batches: [{ quantity: Number(item.quantity), price: Number(item.totalPrice), location: "FRIDGE", expiryDate: null }],
        })),
      }}
      onFinish={(values) => {
        onPendingChange(true);
        complete.mutate(
          {
            confirmUnpurchased: values.confirmUnpurchased ?? false,
            confirmedZeroPriceItemIds: values.confirmZeroPrice ? zeroPriceItems.map((item) => item.id) : [],
            items: values.items.map((item) => ({
              itemId: item.itemId,
              batches: item.batches.map((batch) => ({
                quantity: batch.quantity,
                price: batch.price,
                location: batch.location,
                expiryDate: batch.expiryDate!.format("YYYY-MM-DD"),
              })),
            })),
          },
          {
            onSuccess: () => {
              message.success("Đã hoàn thành danh sách và nhập kho");
              onClose();
            },
            onSettled: () => onPendingChange(false),
          },
        );
      }}
      onFinishFailed={({ errorFields }) => {
        const batchError = errorFields.find((field) => field.name[field.name.length - 1] === "batches");
        message.error(batchError?.errors[0] || errorFields[0]?.errors[0] || "Vui lòng kiểm tra thông tin nhập kho.");
      }}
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
      {invalidPrices.length > 0 && (
        <Alert type="error" showIcon className="mb-4"
          message="Không thể xác định giá của một số món đã mua. Hãy kiểm tra lại danh sách."
          description={invalidPrices.map((item) => item.ingredient?.name || "Nguyên liệu").join(", ")} />
      )}
      {zeroPriceItems.length > 0 && (
        <>
          <Alert type="warning" showIcon className="mb-3"
            message="Các món đã mua sau có giá 0 đồng"
            description={
              <>
                <div>{zeroPriceItems.map((item) =>
                  `${item.ingredient?.name || "Nguyên liệu"} (${item.quantity} ${item.unit?.name || ""})`.trim(),
                ).join(", ")}</div>
                <div>Nếu chưa nhập giá, hãy đóng cửa sổ này và sửa món trước khi hoàn thành.</div>
              </>
            } />
          <Form.Item
            name="confirmZeroPrice"
            valuePropName="checked"
            rules={[{ validator: (_, value) => value ? Promise.resolve() : Promise.reject(new Error("Vui lòng xác nhận giá 0 đồng hoặc cập nhật giá món.")) }]}
          >
            <Checkbox>Tôi xác nhận các món trên thực sự miễn phí.</Checkbox>
          </Form.Item>
        </>
      )}
      {purchased.length === 0 && <Alert type="info" message="Không có món đã mua để nhập kho." className="mb-4" />}
      <Form.List name="items">
        {(itemFields) => itemFields.map((field, index) => {
          const item = purchased[index];
          return (
            <section key={field.key} className="mb-4 rounded-lg border border-slate-200 p-3 dark:border-slate-700">
              <Form.Item name={[field.name, "itemId"]} hidden><input /></Form.Item>
              <div className="mb-2 font-semibold">{item.ingredient?.name || "Nguyên liệu"} — {item.quantity} {item.unit?.name}</div>
              <Form.List
                name={[field.name, "batches"]}
                rules={[{
                  validator: async (_, batches: Batch[] | undefined) => {
                    if (!batches?.length) throw new Error("Vui lòng thêm ít nhất một lô.");
                    if (batches.some((batch) =>
                      typeof batch.quantity !== "number" || !Number.isFinite(batch.quantity) ||
                      batch.quantity < 0.01 || batch.quantity > 99999999.99 ||
                      typeof batch.price !== "number"
                    )) return;
                    const name = item.ingredient?.name || "thực phẩm";
                    const expected = toCents(item.quantity);
                    if (expected <= 0) {
                      throw new Error("Không thể xác định số lượng đã mua.");
                    }
                    const total = batches.reduce((sum, batch) => sum + toCents(batch.quantity), 0);
                    if (total < expected) {
                      const unit = item.unit?.name ? ` ${item.unit.name}` : "";
                      throw new Error(`Tổng các lô ${name} (${total / 100}${unit}) nhỏ hơn số lượng cần mua (${expected / 100}${unit}).`);
                    }
                    const totalPrice = batches.reduce((sum, batch) => sum + toCents(batch.price), 0);
                    if (totalPrice !== toCents(item.totalPrice)) {
                      throw new Error(`Tổng tiền các lô ${name} (${formatMoney(totalPrice)}) phải bằng giá của món (${formatMoney(toCents(item.totalPrice))}). Nếu giá thực trả khác, hãy sửa giá món trước.`);
                    }
                  },
                }]}
              >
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
                        <Form.Item name={[batch.name, "price"]} label="Giá tiền (đ)" rules={[{ required: true, type: "number", min: 0, max: 9999999999999.99, message: "Nhập giá tiền của lô" }]}>
                          <InputNumber min={0} max={9999999999999.99} precision={2} className="w-full" />
                        </Form.Item>
                        <Form.Item name={[batch.name, "location"]} label="Vị trí" rules={[{ required: true, message: "Chọn vị trí" }]}>
                          <Select options={[{ value: "FRIDGE", label: "Ngăn mát" }, { value: "FREEZER", label: "Ngăn đông" }, { value: "PANTRY", label: "Tủ khô" }]} />
                        </Form.Item>
                        <Form.Item name={[batch.name, "expiryDate"]} label="Hạn dùng" rules={[{ required: true, message: "Vui lòng nhập hạn dùng cho từng lô" }]}>
                          <DatePicker format="DD/MM/YYYY" className="w-full" />
                        </Form.Item>
                      </div>
                    ))}
                    <Form.Item noStyle shouldUpdate>
                      {() => {
                        const batches: Partial<Batch>[] = form.getFieldValue(["items", field.name, "batches"]) ?? [];
                        const quantity = batches.reduce((sum, batch) => sum + toCents(batch?.quantity), 0);
                        const price = batches.reduce((sum, batch) => sum + toCents(batch?.price), 0);
                        return (
                          <div className="mb-2 text-sm text-slate-500">
                            Khối lượng: {quantity / 100} / {Number(item.quantity)} {item.unit?.name} · Tiền: {formatMoney(price)} / {formatMoney(toCents(item.totalPrice))}
                          </div>
                        );
                      }}
                    </Form.Item>
                    <Form.ErrorList errors={errors} />
                    <Button onClick={() => add({
                      price: toCents(item.totalPrice) === 0 ? 0 : undefined,
                      location: "FRIDGE",
                      expiryDate: null,
                    })}>Thêm lô</Button>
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
        <Button type="primary" htmlType="submit" loading={complete.isPending} disabled={invalidPrices.length > 0}>Hoàn thành và nhập kho</Button>
      </div>
    </Form>
  );
}
