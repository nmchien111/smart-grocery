import React from "react";
import { Icon } from "@iconify/react";
import { formatNumber } from "@/shared/utils/number.util";
import { FridgeItem } from "../fridgeItem.model";
import { getFoodIcon } from "./foodIcon";

export interface FridgeItemCardProps {
  item: FridgeItem;
  onClick?: (item: FridgeItem) => void;
}

export const getExpiryMeta = (expiryDate?: string | null) => {
  const target = expiryDate ? new Date(expiryDate) : null;
  if (!target || Number.isNaN(target.getTime())) {
    return { color: "default" as const, text: "Chưa có hạn", date: null, days: null };
  }
  const date = target.toLocaleDateString("vi-VN");

  const now = new Date();
  const startToday = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
  const startExpiry = new Date(target.getFullYear(), target.getMonth(), target.getDate()).getTime();
  const diffDays = Math.round((startExpiry - startToday) / (1000 * 60 * 60 * 24));

  if (diffDays < 0) return { color: "red" as const, text: "Hết hạn", date, days: diffDays };
  if (diffDays === 0) return { color: "red" as const, text: "Hôm nay", date, days: diffDays };
  const color = diffDays <= 3 ? ("orange" as const) : ("green" as const);
  return { color, text: `${diffDays} ngày`, date, days: diffDays };
};

/** Lô còn hàng và hết hạn trong 3 ngày tới, gấp nhất đứng trước */
export const getExpiringLots = (items: FridgeItem[]) =>
  items
    .map((item) => ({ item, meta: getExpiryMeta(item.expiryDate) }))
    .filter(({ item, meta }) => meta.days !== null && meta.days <= 3 && Number(item.quantity) > 0)
    .sort((a, b) => a.meta.days! - b.meta.days!);

const EXPIRY_STYLES = {
  green: {
    card: "border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900",
    icon: "bg-emerald-600",
    pill: "bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300",
  },
  orange: {
    card: "border-amber-200 bg-amber-50 dark:border-amber-900 dark:bg-amber-950/40",
    icon: "bg-amber-500",
    pill: "bg-amber-200 text-amber-900 dark:bg-amber-900 dark:text-amber-100",
  },
  red: {
    card: "border-rose-200 bg-rose-50 dark:border-rose-900 dark:bg-rose-950/40",
    icon: "bg-rose-500",
    pill: "bg-rose-200 text-rose-900 dark:bg-rose-900 dark:text-rose-100",
  },
  default: {
    card: "border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900",
    icon: "bg-slate-500",
    pill: "bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300",
  },
};

export const FridgeItemCard: React.FC<FridgeItemCardProps> = ({ item, onClick }) => {
  const expiryMeta = getExpiryMeta(item.expiryDate);
  const name = item.ingredient?.name || "Thực phẩm";
  const unitName = item.unit?.name || "";
  const qtyText = `${formatNumber(Number(item.quantity) || 0, 4, ".", ",")} ${unitName}`.trim();

  const style = EXPIRY_STYLES[expiryMeta.color];

  return (
    <button
      type="button"
      onClick={() => onClick?.(item)}
      className={`flex min-w-0 flex-col items-stretch rounded-2xl border border-solid p-3 text-left cursor-pointer transition-shadow hover:shadow-md ${style.card}`}
    >
      <span className="flex items-center justify-between gap-1">
        <span
          className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-white ${style.icon}`}
        >
          <Icon icon={getFoodIcon(name)} width={20} />
        </span>
        <span className={`rounded-full px-2 py-0.5 text-xs font-semibold ${style.pill}`}>
          {expiryMeta.text}
        </span>
      </span>
      <span className="mt-3 truncate text-sm font-semibold text-slate-900 dark:text-slate-100">
        {name}
      </span>
      <span className="truncate text-lg font-bold text-slate-900 dark:text-slate-50">
        {qtyText}
      </span>
      {expiryMeta.date && (
        <span className="text-xs text-slate-500 dark:text-slate-400">Hạn {expiryMeta.date}</span>
      )}
    </button>
  );
};
