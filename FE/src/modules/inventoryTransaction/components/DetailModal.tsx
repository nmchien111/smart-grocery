import { Descriptions, Modal, Tag } from "antd";
import { inventoryTransactionTypeMap } from "@/shared/constants/enum";
import type { InventoryTransaction } from "../inventoryTransaction.model";
import {
  formatDecimal,
  formatDelta,
  formatTransactionDate,
  getActorName,
  getIngredientName,
  getTransactionColor,
  getUnitName,
  referenceLabels,
  wasteReasonLabels,
} from "../inventoryTransaction.util";

interface InventoryTransactionDetailModalProps {
  item: InventoryTransaction | null;
  onClose: () => void;
}

export function InventoryTransactionDetailModal({ item, onClose }: InventoryTransactionDetailModalProps) {
  const unit = item ? getUnitName(item) : "";

  return (
    <Modal
      title="Chi tiết biến động kho"
      open={item !== null}
      onCancel={onClose}
      footer={null}
      centered
      destroyOnClose
      styles={{ body: { maxHeight: "65vh", overflowY: "auto" } }}
    >
      {item && (
        <Descriptions bordered column={1} size="small" className="break-all">
          <Descriptions.Item label="Mã giao dịch">{item.id}</Descriptions.Item>
          <Descriptions.Item label="Thời gian">{formatTransactionDate(item.createdAt)}</Descriptions.Item>
          <Descriptions.Item label="Loại biến động">
            <Tag color={getTransactionColor(item.transactionType)}>
              {inventoryTransactionTypeMap[item.transactionType] ?? item.transactionType}
            </Tag>
          </Descriptions.Item>
          <Descriptions.Item label="Nguyên liệu">{getIngredientName(item)}</Descriptions.Item>
          <Descriptions.Item label="Mã lô">{item.fridgeItemId}</Descriptions.Item>
          <Descriptions.Item label="Tồn trước">{formatDecimal(item.quantityBefore)} {unit}</Descriptions.Item>
          <Descriptions.Item label="Số lượng thay đổi">{formatDelta(item.quantityDelta)} {unit}</Descriptions.Item>
          <Descriptions.Item label="Tồn sau">{formatDecimal(item.quantityAfter)} {unit}</Descriptions.Item>
          <Descriptions.Item label="Đơn giá vốn">
            {item.unitCost == null ? "Chưa ghi nhận" : `${formatDecimal(item.unitCost)} đ / ${unit}`}
          </Descriptions.Item>
          <Descriptions.Item label="Giá trị thay đổi">
            {item.valueDelta == null ? "Chưa ghi nhận" : `${formatDelta(item.valueDelta)} đ`}
          </Descriptions.Item>
          <Descriptions.Item label="Nguồn">
            {item.referenceType ? referenceLabels[item.referenceType] ?? item.referenceType : "Không ghi nhận"}
          </Descriptions.Item>
          {item.referenceId && <Descriptions.Item label="Mã chứng từ">{item.referenceId}</Descriptions.Item>}
          {item.referenceDetailId && <Descriptions.Item label="Mã chi tiết chứng từ">{item.referenceDetailId}</Descriptions.Item>}
          {item.wasteReason && (
            <Descriptions.Item label="Lý do lãng phí">
              {wasteReasonLabels[item.wasteReason] ?? item.wasteReason}
            </Descriptions.Item>
          )}
          <Descriptions.Item label="Người thực hiện">{getActorName(item)}</Descriptions.Item>
          {item.note && <Descriptions.Item label="Ghi chú">{item.note}</Descriptions.Item>}
        </Descriptions>
      )}
    </Modal>
  );
}