import React, { useEffect } from "react";
import { Alert, Button, Form, InputNumber, Modal, Tag, Typography } from "antd";
import { StorageLocationEnum } from "@/shared/constants/enum";
import { formatNumber } from "@/shared/utils/number.util";
import { FRIDGE_STORAGE_LOCATION_META, FridgeItem } from "../fridgeItem.model";
import { getExpiryMeta } from "./Card";

interface ConsumeFormValues {
  quantity: number;
}

interface ConsumeFridgeItemModalProps {
  open: boolean;
  item: FridgeItem | null;
  loading?: boolean;
  onClose: () => void;
  onConfirm: (item: FridgeItem, quantity: number) => void;
}

export const ConsumeFridgeItemModal: React.FC<ConsumeFridgeItemModalProps> = ({
  open,
  item,
  loading = false,
  onClose,
  onConfirm,
}) => {
  const [form] = Form.useForm<ConsumeFormValues>();
  const maxQty = Number(item?.quantity) || 0;
  const unitName = item?.unit?.name || "";

  useEffect(() => {
    if (!open || !item) return;
    form.setFieldsValue({
      quantity: maxQty > 0 ? Math.min(1, maxQty) : 0,
    });
  }, [open, item, maxQty, form]);

  if (!item) return null;

  const locMeta =
    FRIDGE_STORAGE_LOCATION_META[item.location] ??
    FRIDGE_STORAGE_LOCATION_META[StorageLocationEnum.FRIDGE];

  const expiryText = item.expiryDate
    ? new Date(item.expiryDate).toLocaleDateString("vi-VN")
    : "Chưa xác định";

  const expiryDays = getExpiryMeta(item.expiryDate).days;
  const isExpired = expiryDays !== null && expiryDays < 0;

  const handleFinish = (values: ConsumeFormValues) => {
    onConfirm(item, Number(values.quantity));
  };

  return (
    <Modal
      open={open}
      onCancel={onClose}
      footer={null}
      centered
      destroyOnClose
      width={420}
      title={
        <div className="flex items-center gap-2 pr-6">
          <span className="truncate">Dùng {item.ingredient?.name || "thực phẩm"}</span>
          <Tag color={locMeta.tagColor} className="m-0 rounded-md">
            {locMeta.label}
          </Tag>
        </div>
      }
    >
      <Form<ConsumeFormValues>
        form={form}
        layout="vertical"
        onFinish={handleFinish}
        className="space-y-3 pt-1"
      >
        {isExpired && (
          <Alert
            type="error"
            showIcon
            className="rounded-xl"
            message={`Thực phẩm đã hết hạn ${-expiryDays} ngày`}
            description="Dùng đồ quá hạn có thể gây hại cho sức khỏe. Nếu không còn dùng được, hãy đóng lại và chọn “Ghi nhận lãng phí”."
          />
        )}

        <div className="rounded-xl bg-slate-50 dark:bg-slate-900 px-3 py-2.5 text-xs text-slate-600 dark:text-slate-300 space-y-1.5 border border-slate-200/70 dark:border-slate-800">
          <div className="flex items-center justify-between">
            <span>Tồn kho lô thực phẩm này</span>
            <Typography.Text strong>
              {formatNumber(maxQty, 4, ".", ",")} {unitName}
            </Typography.Text>
          </div>
          <div className="flex items-center justify-between">
            <span>Hạn sử dụng</span>
            <span className="font-medium text-slate-700 dark:text-slate-200">{expiryText}</span>
          </div>
        </div>

        <Form.Item
          name="quantity"
          label={`Số lượng cần dùng (${unitName || "đơn vị"})`}
          rules={[
            { required: true, message: "Nhập số lượng cần dùng" },
            {
              validator: async (_rule, value) => {
                if (value == null) return;
                const num = Number(value);
                if (!Number.isFinite(num) || num <= 0) {
                  throw new Error("Số lượng phải lớn hơn 0");
                }
                if (num > maxQty) {
                  throw new Error("Vượt quá số lượng đang có của lô thực phẩm này");
                }
                if (!/^\d+(?:\.\d{1,2})?$/.test(String(num))) {
                  throw new Error("Số lượng tối đa hai chữ số thập phân");
                }
              },
            },
          ]}
        >
          <InputNumber
            className="w-full"
            min={0.01}
            max={maxQty || undefined}
            step={0.5}
            stringMode={false}
          />
        </Form.Item>

        <div className="flex items-center gap-2">
          <Button
            size="small"
            onClick={() => form.setFieldValue("quantity", Number((maxQty / 2).toFixed(2)))}
            disabled={maxQty <= 0}
          >
            Dùng 1/2
          </Button>
          <Button
            size="small"
            onClick={() => form.setFieldValue("quantity", maxQty)}
            disabled={maxQty <= 0}
          >
            Dùng hết
          </Button>
        </div>

        <div className="flex justify-end gap-2 pt-2">
          <Button onClick={onClose} disabled={loading}>
            Hủy
          </Button>
          <Button type="primary" danger={isExpired} htmlType="submit" loading={loading}>
            {isExpired ? "Vẫn dùng" : "Xác nhận dùng"}
          </Button>
        </div>
      </Form>
    </Modal>
  );
};
