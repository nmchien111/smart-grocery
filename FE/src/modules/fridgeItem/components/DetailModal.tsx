import React, { useEffect, useState } from "react";
import { Button, Descriptions, Modal, Segmented, Tag, Typography } from "antd";
import { Icon } from "@iconify/react";
import { StorageLocationEnum } from "@/shared/constants/enum";
import { formatNumber } from "@/shared/utils/number.util";
import { FRIDGE_STORAGE_LOCATION_META, FRIDGE_STORAGE_TABS, FridgeItem } from "../fridgeItem.model";

interface FridgeItemDetailModalProps {
  open: boolean;
  item: FridgeItem | null;
  moving?: boolean;
  onClose: () => void;
  onMoveLocation: (item: FridgeItem, nextLocation: StorageLocationEnum) => void;
  onConsume?: (item: FridgeItem) => void;
}

export const FridgeItemDetailModal: React.FC<FridgeItemDetailModalProps> = ({
  open,
  item,
  moving = false,
  onClose,
  onMoveLocation,
  onConsume,
}) => {
  const [targetLocation, setTargetLocation] = useState<StorageLocationEnum>(
    StorageLocationEnum.FRIDGE,
  );

  useEffect(() => {
    if (item?.location) {
      setTargetLocation(item.location);
    }
  }, [item]);

  if (!item) return null;

  const currentMeta =
    FRIDGE_STORAGE_LOCATION_META[item.location] ??
    FRIDGE_STORAGE_LOCATION_META[StorageLocationEnum.FRIDGE];
  const qtyText = `${formatNumber(Number(item.quantity) || 0, 4, ".", ",")} ${
    item.unit?.name || ""
  }`.trim();
  const priceNumber = Number(item.price) || 0;
  const isLocationChanged = targetLocation !== item.location;

  return (
    <Modal
      open={open}
      onCancel={onClose}
      footer={null}
      centered
      width={480}
      title={
        <div className="flex items-center gap-2 pr-6">
          <span className="truncate">{item.ingredient?.name || "Chi tiết thực phẩm"}</span>
          <Tag color={currentMeta.tagColor} className="m-0 rounded-md">
            {currentMeta.label}
          </Tag>
        </div>
      }
    >
      <div className="space-y-4 pt-1">
        <Descriptions column={1} size="small" bordered className="rounded-xl overflow-hidden">
          <Descriptions.Item label="Số lượng hiện tại">
            <span className="font-medium">{qtyText}</span>
          </Descriptions.Item>
          <Descriptions.Item label="Hạn sử dụng">
            {item.expiryDate
              ? new Date(item.expiryDate).toLocaleDateString("vi-VN")
              : "Chưa xác định"}
          </Descriptions.Item>
          <Descriptions.Item label="Giá nhập">
            {priceNumber > 0 ? `${formatNumber(priceNumber, 0, ".", ",")} đ` : "Chưa ghi nhận"}
          </Descriptions.Item>
          <Descriptions.Item label="Nguồn gốc">
            {item.shoppingListItemId ? "Nhập từ danh sách đi chợ" : "Nhập thủ công"}
          </Descriptions.Item>
        </Descriptions>

        <div className="space-y-2 rounded-2xl bg-slate-50 dark:bg-slate-900/70 p-3 border border-slate-200 dark:border-slate-800">
          <Typography.Text strong className="block text-sm">
            Chuyển vị trí lưu trữ
          </Typography.Text>
          <Segmented
            block
            value={targetLocation}
            options={FRIDGE_STORAGE_TABS}
            onChange={(val) => setTargetLocation(val as StorageLocationEnum)}
            className="rounded-xl"
          />
          <div className="flex justify-end pt-1">
            <Button
              type="primary"
              disabled={!isLocationChanged}
              loading={moving}
              icon={<Icon icon="solar:transfer-horizontal-linear" width={16} />}
              onClick={() => onMoveLocation(item, targetLocation)}
              className="rounded-xl"
            >
              Chuyển sang {FRIDGE_STORAGE_LOCATION_META[targetLocation].label}
            </Button>
          </div>
        </div>

        <div className="flex items-center justify-between gap-2 pt-1">
          {onConsume ? (
            <Button
              onClick={() => onConsume(item)}
              className="rounded-xl"
              icon={<Icon icon="solar:chef-hat-linear" width={16} />}
            >
              Dùng thực phẩm
            </Button>
          ) : (
            <div />
          )}
          <Button onClick={onClose} className="rounded-xl">
            Đóng
          </Button>
        </div>
      </div>
    </Modal>
  );
};
