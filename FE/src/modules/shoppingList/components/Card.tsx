import React from "react";
import { Card, Progress, Tag } from "antd";
import { Icon } from "@iconify/react";
import dayjs from "dayjs";
import DropdownAction from "@/shared/components/dropdown/ActionMenu";
import ActionButtons from "@/shared/components/button/ActionButtons";
import { ShoppingListStatusEnum } from "@/shared/constants/enum";
import { formatNumber } from "@/shared/utils/number.util";
import { ShoppingList, getItemProgress } from "../shoppingList.model";

export interface ShoppingListCardProps {
  item: ShoppingList;
  className?: string;
  style?: React.CSSProperties;
  selected?: boolean;
  onClick?: (item: ShoppingList, event?: React.MouseEvent) => void;
  onEdit?: (item: ShoppingList) => void;
  onDelete?: (item: ShoppingList) => void;
}

const getStatusMeta = (status: ShoppingListStatusEnum) => {
  switch (status) {
    case ShoppingListStatusEnum.COMPLETED:
      return {
        color: "green" as const,
        label: "Đã hoàn tất",
        pill: "bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300",
        icon: "solar:check-circle-linear",
        tone: "bg-emerald-600",
      };
    case ShoppingListStatusEnum.PARTIAL:
      return {
        color: "orange" as const,
        label: "Đang mua dở",
        pill: "bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300",
        icon: "solar:cart-large-2-linear",
        tone: "bg-amber-500",
      };
    case ShoppingListStatusEnum.OPEN:
    default:
      return {
        color: "processing" as const,
        label: "Đang mở",
        pill: "bg-sky-100 text-sky-800 dark:bg-sky-950 dark:text-sky-300",
        icon: "solar:cart-large-2-linear",
        tone: "bg-amber-500",
      };
  }
};

const formatTotalAmount = (totalAmount?: number | string | null) => {
  const parsed = Number(totalAmount ?? 0);
  const safeValue = Number.isFinite(parsed) ? parsed : 0;
  return formatNumber(safeValue, 2, ".", ",");
};

export const ShoppingListCardBase: React.FC<ShoppingListCardProps> = ({
  item,
  className = "",
  style,
  selected,
  onClick,
  onEdit,
  onDelete,
}) => {
  const statusMeta = getStatusMeta(item.status);
  const progress = getItemProgress(item);
  const totalAmountText = formatTotalAmount(item.totalAmount);

  return (
    <Card
      onClick={(e) => onClick?.(item, e)}
      className={`
        rounded-2xl cursor-pointer transition-all
        border border-slate-200 dark:border-slate-800
        bg-white dark:bg-slate-900 hover:shadow-md
        ${selected ? "ring-2 ring-primary border-primary/50" : ""}
        ${className}
      `}
      style={style}
      styles={{ body: { padding: 14 } }}
    >
      <div className="space-y-3">
        <div className="flex items-start gap-3">
          <span
            className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-white ${statusMeta.tone}`}
          >
            <Icon icon={statusMeta.icon} width={22} />
          </span>
          <div className="min-w-0 flex-1">
            <h3 className="m-0 truncate text-base font-semibold text-slate-900 dark:text-slate-100">
              {item.name}
            </h3>
            {item.description && (
              <p className="m-0 line-clamp-1 text-xs text-slate-500 dark:text-slate-400">
                {item.description}
              </p>
            )}
            <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
              <span className={`rounded-full px-2 py-0.5 font-medium ${statusMeta.pill}`}>
                {statusMeta.label}
              </span>
              <span className="inline-flex items-center gap-1">
                <Icon icon="solar:calendar-linear" width={14} />
                {dayjs(item.shoppingDate ?? item.createdAt).format("DD/MM/YYYY")}
              </span>
            </div>
          </div>

          <div
            className="shrink-0"
            onClick={(e) => e.stopPropagation()}
            onKeyDown={(e) => e.stopPropagation()}
          >
            <DropdownAction
              layout="horizontal"
              onEdit={onEdit ? () => onEdit(item) : undefined}
              onDelete={onDelete ? () => onDelete(item) : undefined}
            />
          </div>
        </div>

        <div className="flex items-center justify-between gap-2 rounded-xl bg-slate-50 px-3 py-2 text-xs dark:bg-slate-950">
          <span className="inline-flex min-w-0 items-center gap-1 text-slate-500 dark:text-slate-400">
            <Icon icon="solar:cart-check-linear" width={15} className="shrink-0" />
            {progress ? `${progress.checked}/${progress.total} món đã mua` : "Chạm để xem chi tiết"}
          </span>
          <span className="shrink-0 text-sm font-semibold text-emerald-800 dark:text-emerald-300">
            {totalAmountText}
          </span>
        </div>

        {progress && (
          <Progress
            percent={progress.percent}
            showInfo={false}
            size="small"
            strokeColor="#059669"
            className="!m-0 block !leading-none"
          />
        )}
      </div>
    </Card>
  );
};

export const ShoppingListCardLite: React.FC<ShoppingListCardProps> = ({
  item,
  className = "",
  style,
  selected,
  onClick,
  onEdit,
  onDelete,
}) => {
  const statusMeta = getStatusMeta(item.status);
  const progress = getItemProgress(item);
  const totalAmountText = formatTotalAmount(item.totalAmount);

  return (
    <div
      onClick={(e) => onClick?.(item, e)}
      className={`
        flex items-center justify-between gap-3 w-full px-3.5 py-2.5 rounded-xl border
        cursor-pointer text-sm transition-all hover:shadow-sm
        ${
          selected
            ? "bg-primary/5 border-primary/40 dark:bg-primary/10"
            : "bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 hover:border-primary/40"
        }
        ${className}
      `}
      style={style}
    >
      <div className="min-w-0 flex-1 space-y-0.5">
        <div className="flex items-center gap-2">
          <span
            className="font-medium text-slate-900 dark:text-slate-100 truncate"
            title={item.name}
          >
            {item.name}
          </span>
          <Tag color={statusMeta.color} className="m-0 text-[11px]">
            {statusMeta.label}
          </Tag>
        </div>
        <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
          <span>
            {progress ? `${progress.checked}/${progress.total} món đã mua` : "Chạm để xem chi tiết"}
          </span>
          <span>•</span>
          <span className="font-medium text-slate-700 dark:text-slate-200">{totalAmountText}</span>
        </div>
      </div>

      <div
        className="shrink-0"
        onClick={(e) => e.stopPropagation()}
        onKeyDown={(e) => e.stopPropagation()}
      >
        <ActionButtons
          onEdit={onEdit ? () => onEdit(item) : undefined}
          onDelete={onDelete ? () => onDelete(item) : undefined}
        />
      </div>
    </div>
  );
};
