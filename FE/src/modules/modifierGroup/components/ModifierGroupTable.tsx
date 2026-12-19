import TableColumnConfig, { ObjectTableProps } from "@/shared/components/table/TableColumnConfig";
import { ModifierGroup } from "../modifierGroup.model";

export const ModifierGroupTable: React.FC<ObjectTableProps> = ({ ...rest }) => {
  const columns: any = [
    {
      title: "Nhóm lựa chọn",
      dataIndex: "name",
      key: "name",
      width: 250,
    },
    {
      title: "Chi tiết lựa chọn",
      dataIndex: "options",
      key: "options",
      render: (options: ModifierGroup["options"]) =>
        options?.map((opt) => opt.name)?.join(", ") || "",
    },
  ];

  return (
    <TableColumnConfig
      columns={columns}
      itemName={"nhóm"}
      tableKey={"modifier-group-table"}
      {...rest}
    />
  );
};
