import TableColumnConfig, { ObjectTableProps } from "@/shared/components/table/TableColumnConfig";
import { FridgeItem } from "../fridgeItem.model";
import { formatMoney, formatQuantity } from "@/shared/utils/number.util";

interface FridgeItemTableProps extends ObjectTableProps {
  dataSource: FridgeItem[];
  onImport?: (record: FridgeItem) => void;
}

export const FridgeItemTable: React.FC<FridgeItemTableProps> = ({ onImport, ...rest }) => {
  const columns: any = [
    {
      title: "Mã nguyên liệu",
      dataIndex: "code",
      key: "code",
      width: 150,
      className: "font-mono",
    },
    {
      title: "Tên nguyên liệu",
      dataIndex: "name",
      key: "name",
      width: 180,
    },
    {
      title: "ĐVT",
      dataIndex: ["baseUnit", "name"],
      key: "baseUnitName",
      width: 100,
      align: "center",
    },
    {
      title: "Giá nhập mặc định",
      dataIndex: "defaultCostPerBaseUnit",
      key: "defaultCostPerBaseUnit",
      align: "right",
      width: 180,
      render: (value: number) => formatMoney(value),
    },
    {
      title: "Giá nhập gần nhất",
      dataIndex: "lastCostPerBaseUnit",
      key: "lastCostPerBaseUnit",
      align: "right",
      width: 180,
      render: (value: number) => formatMoney(value),
    },
    {
      title: "SL tồn",
      dataIndex: "stockQuantity",
      key: "stockQuantity",
      align: "right",
      width: 180,
      render: (value: number) => formatQuantity(value),
    },
    {
      title: "Giá trị tồn",
      dataIndex: "stockValue",
      key: "stockValue",
      align: "right",
      width: 180,
      render: (value: number) => formatMoney(value),
    },
  ];

  return (
    <TableColumnConfig columns={columns} {...rest} itemName="nguyên liệu" tableKey="fridgeItem" />
  );
};
