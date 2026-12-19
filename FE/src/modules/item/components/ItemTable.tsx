import TableColumnConfig, { ObjectTableProps } from "@/shared/components/table/TableColumnConfig";
import { Item } from "../item.model";

export const ItemTable: React.FC<ObjectTableProps> = ({ ...rest }) => {
  const columns: any = [
    {
      title: "Nhóm lựa chọn",
      dataIndex: "name",
      key: "name",
      width: 250,
    },
  ];

  return (
    <TableColumnConfig columns={columns} itemName={"mặt hàng"} tableKey={"item-table"} {...rest} />
  );
};
