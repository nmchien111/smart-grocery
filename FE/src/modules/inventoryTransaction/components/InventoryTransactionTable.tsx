import { Button, Table, Tag } from "antd";
import type { TableColumnsType } from "antd";
import { inventoryTransactionTypeMap } from "@/shared/constants/enum";
import { checkSelection } from "@/shared/utils/common.util";
import type { InventoryTransaction } from "../inventoryTransaction.model";
import {
  formatDecimal,
  formatDelta,
  formatTransactionDate,
  getActorName,
  getIngredientName,
  getTransactionColor,
  getUnitName,
} from "../inventoryTransaction.util";

interface InventoryTransactionTableProps {
  items: InventoryTransaction[];
  onSelect: (item: InventoryTransaction) => void;
}

export function InventoryTransactionTable({ items, onSelect }: InventoryTransactionTableProps) {
  const columns: TableColumnsType<InventoryTransaction> = [
    {
      title: "Thời gian",
      key: "createdAt",
      width: 150,
      render: (_, item) => formatTransactionDate(item.createdAt),
    },
    {
      title: "Nguyên liệu",
      key: "ingredient",
      width: 190,
      render: (_, item) => getIngredientName(item),
    },
    {
      title: "Loại biến động",
      key: "transactionType",
      width: 180,
      render: (_, item) => (
        <Tag color={getTransactionColor(item.transactionType)}>
          {inventoryTransactionTypeMap[item.transactionType] ?? item.transactionType}
        </Tag>
      ),
    },
    {
      title: "Thay đổi",
      key: "quantityDelta",
      width: 160,
      align: "right",
      render: (_, item) => `${formatDelta(item.quantityDelta)} ${getUnitName(item)}`,
    },
    {
      title: "Tồn trước",
      key: "quantityBefore",
      width: 140,
      align: "right",
      render: (_, item) => `${formatDecimal(item.quantityBefore)} ${getUnitName(item)}`,
    },
    {
      title: "Tồn sau",
      key: "quantityAfter",
      width: 140,
      align: "right",
      render: (_, item) => `${formatDecimal(item.quantityAfter)} ${getUnitName(item)}`,
    },
    {
      title: "Giá trị thay đổi",
      key: "valueDelta",
      width: 160,
      align: "right",
      render: (_, item) => item.valueDelta == null ? "Chưa ghi nhận" : `${formatDelta(item.valueDelta)} đ`,
    },
    {
      title: "Người thực hiện",
      key: "actor",
      width: 180,
      render: (_, item) => getActorName(item),
    },
    {
      title: "Chi tiết",
      key: "detail",
      width: 100,
      render: (_, item) => (
        <Button
          type="link"
          onClick={(event) => {
            event.stopPropagation();
            onSelect(item);
          }}
          aria-label={`Xem chi tiết ${getIngredientName(item)}`}
        >
          Xem
        </Button>
      ),
    },
  ];

  return (
    <Table<InventoryTransaction>
      rowKey="id"
      columns={columns}
      dataSource={items}
      pagination={false}
      scroll={{ x: 1400 }}
      onRow={(item) => ({
        onClick: () => {
          if (!checkSelection()) onSelect(item);
        },
        className: "cursor-pointer",
      })}
    />
  );
}