import { Empty, Table } from "antd";
import type { ColumnsType } from "antd/es/table";
import type { ReportQuantity } from "../report.model";
import { formatReportDecimal } from "../reportSummary.util";

const quantityColumns: ColumnsType<ReportQuantity> = [
  {
    title: "Nguyên liệu",
    dataIndex: "ingredientName",
    render: (name: string | null) => name || "Không xác định",
  },
  {
    title: "Đơn vị",
    dataIndex: "unitName",
    render: (name: string | null) => name || "Không xác định",
  },
  {
    title: "Số lượng",
    dataIndex: "quantity",
    align: "right",
    render: (value: string, item) => [formatReportDecimal(value)].filter(Boolean).join(" "),
  },
];

export function ReportQuantityTable({ items }: { items: ReportQuantity[] }) {
  return items.length ? (
    <Table
      columns={quantityColumns}
      dataSource={items}
      rowKey={(item) => JSON.stringify([item.ingredientId, item.unitId])}
      size="small"
      pagination={items.length > 10 ? { pageSize: 10, size: "small" } : false}
    />
  ) : (
    <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description="Không có dữ liệu" />
  );
}
