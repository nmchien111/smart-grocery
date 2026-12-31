import { Button, Card, Tag, Typography } from "antd";
import { inventoryTransactionTypeMap } from "@/shared/constants/enum";
import type { InventoryTransaction } from "../inventoryTransaction.model";
import {
  formatDecimal,
  formatDelta,
  formatTransactionDate,
  getIngredientName,
  getTransactionColor,
  getUnitName,
} from "../inventoryTransaction.util";

interface InventoryTransactionCardProps {
  item: InventoryTransaction;
  onSelect: (item: InventoryTransaction) => void;
}

export function InventoryTransactionCard({ item, onSelect }: InventoryTransactionCardProps) {
  const unit = getUnitName(item);
  return (
    <Card
      className="rounded-2xl border-slate-200 dark:border-slate-800 dark:bg-slate-900"
      styles={{ body: { padding: 16 } }}
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <Tag color={getTransactionColor(item.transactionType)} className="m-0 rounded-md">
          {inventoryTransactionTypeMap[item.transactionType] ?? item.transactionType}
        </Tag>
        <span className="text-xs text-slate-500 dark:text-slate-400">
          {formatTransactionDate(item.createdAt)}
        </span>
      </div>
      <div className="mt-3 flex flex-wrap items-start justify-between gap-2">
        <div className="min-w-0">
          <Typography.Text strong className="break-all">
            {getIngredientName(item)}
          </Typography.Text>
          <div className="mt-1 break-words text-xs text-slate-500 dark:text-slate-400">
            Tồn lô: {formatDecimal(item.quantityBefore)} → {formatDecimal(item.quantityAfter)}{" "}
            {unit}
          </div>
        </div>
        <div className="min-w-0 text-right">
          <Typography.Text strong className="block break-words">
            {formatDelta(item.quantityDelta)} {unit}
          </Typography.Text>
          <span className="text-xs text-slate-500 dark:text-slate-400">
            {item.valueDelta == null
              ? "Chưa ghi nhận giá trị"
              : `${formatDelta(item.valueDelta)} đ`}
          </span>
        </div>
      </div>
      <div className="mt-3 flex justify-end border-t border-slate-200 pt-2 dark:border-slate-700">
        <Button
          type="link"
          onClick={() => onSelect(item)}
          aria-label={`Xem chi tiết ${getIngredientName(item)}`}
        >
          Chi tiết
        </Button>
      </div>
    </Card>
  );
}
