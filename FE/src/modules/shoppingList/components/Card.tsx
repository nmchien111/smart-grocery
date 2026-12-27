import React from "react";
import { Card, Progress, Tag } from "antd";
import { Icon } from "@iconify/react";
import DropdownAction from "@/shared/components/dropdown/ActionMenu";
import ActionButtons from "@/shared/components/button/ActionButtons";
import { ShoppingListStatusEnum } from "@/shared/constants/enum";
import { formatNumber } from "@/shared/utils/number.util";
import { ShoppingList } from "../shoppingList.model";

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
      return { color: "green" as const, label: "Đã hoàn tất" };
    case ShoppingListStatusEnum.PARTIAL:
      return { color: "orange" as const, label: "Đang mua dở" };
    case ShoppingListStatusEnum.OPEN:
    default:
      return { color: "processing" as const, label: "Đang mở" };
  }
};

const getItemProgress = (item: ShoppingList) => {
  const hasStats =
    typeof item.totalItemsCount === "number" ||
    typeof item.checkedCount === "number" ||
    Array.isArray(item.shoppingListItems);

  if (!hasStats) {
    return null;
  }

  const total = item.totalItemsCount ?? item.shoppingListItems?.length ?? 0;
  const checked =
    item.checkedCount ?? item.shoppingListItems?.filter((i) => i.isPurchased).length ?? 0;
  const percent = total > 0 ? Math.round((checked / total) * 100) : 0;

  return { total, checked, percent };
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
      <div className="space-y-2.5">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0 flex-1 space-y-1">
            <div className="flex items-center gap-2 flex-wrap">
              <h3 className="m-0 text-base font-semibold truncate text-slate-900 dark:text-slate-100">
                {item.name}
              </h3>
              <Tag color={statusMeta.color} className="m-0 rounded-md">
                {statusMeta.label}
              </Tag>
            </div>
            {item.description && (
              <p className="m-0 text-xs text-slate-500 dark:text-slate-400 line-clamp-2">
                {item.description}
              </p>
            )}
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

        <div className="flex items-center justify-between text-xs">
          <span className="text-slate-500 dark:text-slate-400">Tổng tiền</span>
          <span className="font-semibold text-slate-900 dark:text-slate-100">
            {totalAmountText}
          </span>
        </div>

        {progress ? (
          <div className="space-y-1 pt-0.5">
            <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
              <span className="inline-flex items-center gap-1">
                <Icon icon="solar:cart-check-linear" width={15} />
                {progress.checked}/{progress.total} món đã mua
              </span>
              <span>{progress.percent}%</span>
            </div>
            <Progress
              percent={progress.percent}
              showInfo={false}
              size="small"
              strokeColor={statusMeta.color === "green" ? "#16a34a" : undefined}
            />
          </div>
        ) : (
          <div className="flex items-center justify-between pt-0.5 text-xs text-slate-400 dark:text-slate-500">
            <span className="inline-flex items-center gap-1">
              <Icon icon="solar:list-check-linear" width={15} />
              Chạm để xem chi tiết
            </span>
            <Icon icon="solar:alt-arrow-right-linear" width={14} />
          </div>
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
