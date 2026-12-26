import TableColumnConfig, { ObjectTableProps } from "@/shared/components/table/TableColumnConfig";
import { Ingredient } from "../ingredient.model";

interface IngredientTableProps extends ObjectTableProps {
  dataSource: Ingredient[];
  onImport?: (record: Ingredient) => void;
}

export const IngredientTable: React.FC<IngredientTableProps> = ({ onImport, ...rest }) => {
  const columns: any = [
    {
      title: "Tên nguyên liệu",
      dataIndex: "name",
      key: "name",
      width: 220,
    },
    {
      title: "Đơn vị tính",
      dataIndex: ["baseUnit", "name"],
      key: "baseUnitName",
      width: 100,
      align: "center",
    },
    {
      title: "Hướng dẫn bảo quản",
      dataIndex: "storageTip",
      key: "storageTip",
      width: 320,
    },
    {
      title: "Trạng thái",
      dataIndex: "isVerified",
      key: "isVerified",
      align: "center",
      width: 120,
      render: (isVerified: boolean) => (isVerified ? "Đã xác minh" : "Chưa xác minh"),
    },
  ];

  return (
    <TableColumnConfig columns={columns} {...rest} itemName="nguyên liệu" tableKey="ingredient" />
  );
};
