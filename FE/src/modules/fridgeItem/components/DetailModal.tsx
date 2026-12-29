import React, { useEffect, useState } from "react";
import { Button, Modal, Segmented, Typography } from "antd";
import { Icon } from "@iconify/react";
import { StorageLocationEnum } from "@/shared/constants/enum";
import { formatNumber } from "@/shared/utils/number.util";
import { FRIDGE_STORAGE_LOCATION_META, FRIDGE_STORAGE_TABS, FridgeItem } from "../fridgeItem.model";
import { getFoodIcon } from "./foodIcon";

interface FridgeItemDetailModalProps {
  open: boolean;
  item: FridgeItem | null;
  moving?: boolean;
  onClose: () => void;
  onMoveLocation: (item: FridgeItem, nextLocation: StorageLocationEnum) => void;
  onConsume?: (item: FridgeItem) => void;
  onWaste?: (item: FridgeItem) => void;
}

export const FridgeItemDetailModal: React.FC<FridgeItemDetailModalProps> = ({
  open,
  item,
  moving = false,
  onClose,
  onMoveLocation,
  onConsume,
  onWaste,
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
  const details = [
    { label: "Số lượng hiện tại", value: qtyText },
    {
      label: "Hạn sử dụng",
      value: item.expiryDate
        ? new Date(item.expiryDate).toLocaleDateString("vi-VN")
        : "Chưa xác định",
    },
    {
      label: "Giá nhập",
      value: priceNumber > 0 ? `${formatNumber(priceNumber, 0, ".", ",")} đ` : "Chưa ghi nhận",
    },
    {
      label: "Nguồn gốc",
      value: item.shoppingListItemId ? "Nhập từ danh sách đi chợ" : "Nhập thủ công",
    },
  ];

  return (
    <Modal
      open={open}
      onCancel={onClose}
      footer={null}
      centered
      width={480}
      title={
        <div className="flex items-center gap-3 pr-6">
          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-emerald-600 text-white">
            <Icon icon={getFoodIcon(item.ingredient?.name || "")} width={22} />
          </span>
          <div className="min-w-0">
            <div className="truncate">{item.ingredient?.name || "Chi tiết thực phẩm"}</div>
            <div className="flex items-center gap-1 text-xs font-normal text-slate-500 dark:text-slate-400">
              <Icon icon={currentMeta.icon} width={14} />
              {currentMeta.label}
            </div>
          </div>
        </div>
      }
    >
      <div className="space-y-3 pt-2">
        <dl className="m-0 grid grid-cols-2 gap-2">
          {details.map(({ label, value }) => (
            <div key={label} className="rounded-2xl bg-slate-50 p-3 dark:bg-slate-800/60">
              <dt className="text-xs text-slate-500 dark:text-slate-400">{label}</dt>
              <dd className="m-0 mt-0.5 font-semibold text-slate-900 dark:text-slate-100">
                {value}
              </dd>
            </div>
          ))}
        </dl>

        <div className="space-y-2 rounded-2xl border border-solid border-slate-200 p-3 dark:border-slate-800">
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
          {isLocationChanged && (
            <Button
              block
              type="primary"
              shape="round"
              loading={moving}
              icon={<Icon icon="solar:transfer-horizontal-linear" width={16} />}
              onClick={() => onMoveLocation(item, targetLocation)}
            >
              Chuyển sang {FRIDGE_STORAGE_LOCATION_META[targetLocation].label}
            </Button>
          )}
        </div>

        {(onConsume || onWaste) && (
          <div className="flex flex-col gap-2 pt-1 sm:flex-row">
            {onConsume && (
              <Button
                type="primary"
                size="large"
                shape="round"
                className="sm:flex-1"
                onClick={() => onConsume(item)}
                icon={<Icon icon="solar:chef-hat-linear" width={16} />}
              >
                Dùng thực phẩm
              </Button>
            )}
            {onWaste && (
              <Button
                danger
                size="large"
                shape="round"
                className="sm:flex-1"
                onClick={() => onWaste(item)}
              >
                Ghi nhận lãng phí
              </Button>
            )}
          </div>
        )}
      </div>
    </Modal>
  );
};
