import { useEffect } from "react";
import { Alert, Button, Form, Input, InputNumber, Modal, Select, Typography } from "antd";
import dayjs from "dayjs";
import { InventoryWasteReasonEnum } from "@/shared/constants/enum";
import { formatNumber } from "@/shared/utils/number.util";
import { FridgeItem, WasteFridgeItemPayload } from "../fridgeItem.model";

type WasteFormValues = Omit<WasteFridgeItemPayload, "id">;

interface WasteFridgeItemModalProps {
  item: FridgeItem | null;
  loading: boolean;
  error: string | null;
  onClose: () => void;
  onConfirm: (payload: WasteFridgeItemPayload) => void;
}

export const WasteFridgeItemModal: React.FC<WasteFridgeItemModalProps> = ({
  item,
  loading,
  error,
  onClose,
  onConfirm,
}) => {
  const [form] = Form.useForm<WasteFormValues>();
  const reason = Form.useWatch("reason", form);
  const itemId = item?.id;

  useEffect(() => {
    if (itemId) form.resetFields();
  }, [form, itemId]);

  if (!item) return null;

  const maxQty = Number(item.quantity);
  const expiry = item.expiryDate ? dayjs(item.expiryDate) : null;
  const showExpiryWarning =
    reason === InventoryWasteReasonEnum.EXPIRED &&
    (!expiry?.isValid() || expiry.startOf("day").isAfter(dayjs().startOf("day")));

  return (
    <Modal
      title={`Ghi nhận lãng phí: ${item.ingredient?.name || "thực phẩm"}`}
      open
      onCancel={onClose}
      closable={!loading}
      maskClosable={!loading}
      keyboard={!loading}
      footer={null}
      centered
      width={480}
      style={{ maxWidth: "calc(100vw - 32px)" }}
      destroyOnClose
    >
      <Form<WasteFormValues>
        form={form}
        layout="vertical"
        onFinish={({ quantity, reason: selectedReason, note }) =>
          onConfirm({ id: item.id, quantity, reason: selectedReason, ...(note?.trim() ? { note: note.trim() } : {}) })
        }
      >
        <div className="mb-4 space-y-1 rounded-xl bg-slate-50 p-3 dark:bg-slate-900">
          <div>
            Số lượng còn lại:{" "}
            <Typography.Text strong>
              {formatNumber(maxQty, 2, ".", ",")} {item.unit?.name || ""}
            </Typography.Text>
          </div>
          <div>Hạn sử dụng: {expiry?.isValid() ? expiry.format("DD/MM/YYYY") : "Chưa xác định"}</div>
        </div>

        {error && <Alert type="error" showIcon message={error} className="mb-4" />}

        <Form.Item
          name="quantity"
          label={`Số lượng lãng phí (${item.unit?.name || "đơn vị"})`}
          rules={[
            { required: true, message: "Nhập số lượng lãng phí" },
            {
              validator: async (_rule, value: number | null) => {
                if (value == null) return;
                if (typeof value !== "number" || !Number.isFinite(value) || value <= 0) {
                  throw new Error("Số lượng phải lớn hơn 0");
                }
                if (!/^\d+(?:\.\d{1,2})?$/.test(String(value))) {
                  throw new Error("Số lượng tối đa hai chữ số thập phân");
                }
                if (value > maxQty || value > 99999999.99) {
                  throw new Error("Số lượng vượt quá tồn kho của lô");
                }
              },
            },
          ]}
        >
          <InputNumber className="w-full" min={0.01} step={0.01} disabled={loading} />
        </Form.Item>
        <Button size="small" className="mb-4" onClick={() => form.setFieldValue("quantity", maxQty)} disabled={loading}>
          Bỏ hết
        </Button>

        <Form.Item name="reason" label="Lý do" rules={[{ required: true, message: "Chọn lý do lãng phí" }]}>
          <Select
            placeholder="Chọn lý do"
            disabled={loading}
            options={[
              { value: InventoryWasteReasonEnum.EXPIRED, label: "Hết hạn" },
              { value: InventoryWasteReasonEnum.SPOILED, label: "Hư hỏng" },
              { value: InventoryWasteReasonEnum.SPILLED, label: "Rơi / đổ" },
              { value: InventoryWasteReasonEnum.OTHER, label: "Khác" },
            ]}
          />
        </Form.Item>
        {showExpiryWarning && (
          <Alert
            type="warning"
            showIcon
            message="Lô chưa hết hạn hoặc chưa có hạn dùng. Bạn vẫn có thể tiếp tục."
            className="mb-4"
          />
        )}
        <Form.Item name="note" label="Ghi chú" rules={[{ max: 500, message: "Ghi chú tối đa 500 ký tự" }]}>
          <Input.TextArea rows={2} maxLength={500} disabled={loading} />
        </Form.Item>
        <div className="flex flex-wrap justify-end gap-2">
          <Button onClick={onClose} disabled={loading}>Hủy</Button>
          <Button type="primary" danger htmlType="submit" loading={loading}>Xác nhận lãng phí</Button>
        </div>
      </Form>
    </Modal>
  );
};
