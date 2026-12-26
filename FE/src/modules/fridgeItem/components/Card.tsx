import React from "react";
import { Card, Tag } from "antd";
import { Icon } from "@iconify/react";
import { StorageLocationEnum } from "@/shared/constants/enum";
import { formatNumber } from "@/shared/utils/number.util";
import { FRIDGE_STORAGE_LOCATION_META, FridgeItem } from "../fridgeItem.model";

export interface FridgeItemCardProps {
  item: FridgeItem;
  showLocationBadge?: boolean;
  onClick?: (item: FridgeItem) => void;
  onConsume?: (item: FridgeItem) => void;
}

const getExpiryMeta = (expiryDate?: string | null) => {
  if (!expiryDate) return null;

  const target = new Date(expiryDate);
  if (Number.isNaN(target.getTime())) return null;

  const now = new Date();
  const startToday = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
  const startExpiry = new Date(target.getFullYear(), target.getMonth(), target.getDate()).getTime();
  const diffDays = Math.round((startExpiry - startToday) / (1000 * 60 * 60 * 24));

  if (diffDays < 0) {
    return { color: "red" as const, text: `Hết hạn ${Math.abs(diffDays)} ngày` };
  }
  if (diffDays === 0) {
    return { color: "red" as const, text: "Hết hạn hôm nay" };
  }
  if (diffDays <= 3) {
    return { color: "orange" as const, text: `Còn ${diffDays} ngày` };
  }
  return { color: "green" as const, text: `HSD ${target.toLocaleDateString("vi-VN")}` };
};

export const FridgeItemCard: React.FC<FridgeItemCardProps> = ({
  item,
  showLocationBadge = false,
  onClick,
  onConsume,
}) => {
  const locationMeta =
    FRIDGE_STORAGE_LOCATION_META[item.location] ??
    FRIDGE_STORAGE_LOCATION_META[StorageLocationEnum.FRIDGE];
  const expiryMeta = getExpiryMeta(item.expiryDate);

  const name = item.ingredient?.name || "Thực phẩm";
  const unitName = item.unit?.name || "";
  const qtyText = `${formatNumber(Number(item.quantity) || 0, 4, ".", ",")} ${unitName}`.trim();
  const priceNumber = Number(item.price) || 0;

  return (
    <Card
      onClick={() => onClick?.(item)}
      className={`
        rounded-2xl cursor-pointer transition-all
        border border-slate-200 dark:border-slate-800
        bg-white dark:bg-slate-900 hover:shadow-md
        ${locationMeta.accentClass}
      `}
      styles={{ body: { padding: 14 } }}
    >
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0 flex-1 space-y-1.5">
          <div className="flex items-center gap-2 flex-wrap">
            <h3 className="m-0 text-base font-semibold truncate text-slate-900 dark:text-slate-100">
              {name}
            </h3>
            {expiryMeta && (
              <Tag color={expiryMeta.color} className="m-0 rounded-md">
                {expiryMeta.text}
              </Tag>
            )}
            {showLocationBadge && (
              <Tag
                color={locationMeta.tagColor}
                className="m-0 rounded-md inline-flex items-center gap-1"
              >
                <Icon icon={locationMeta.icon} width={13} />
                {locationMeta.label}
              </Tag>
            )}
          </div>

          <div className="flex items-center gap-3 text-xs text-slate-500 dark:text-slate-400 flex-wrap">
            <span className="font-medium text-slate-700 dark:text-slate-200">{qtyText}</span>
            {priceNumber > 0 && <span>{formatNumber(priceNumber, 0, ".", ",")} đ</span>}
            {item.shoppingListItemId && (
              <span className="inline-flex items-center gap-1 text-emerald-600 dark:text-emerald-400">
                <Icon icon="solar:cart-check-linear" width={14} />
                Từ đi chợ
              </span>
            )}
          </div>
        </div>

        <div
          className="flex items-center gap-1.5 shrink-0"
          onClick={(e) => e.stopPropagation()}
          onKeyDown={(e) => e.stopPropagation()}
        >
          {onConsume && (
            <button
              type="button"
              onClick={() => onConsume(item)}
              className="px-2.5 py-1 rounded-lg text-xs font-medium bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300 hover:bg-emerald-100"
            >
              Dùng
            </button>
          )}
          <Icon
            icon="solar:alt-arrow-right-linear"
            width={18}
            className="text-slate-400 dark:text-slate-500"
          />
        </div>
      </div>
    </Card>
  );
};
