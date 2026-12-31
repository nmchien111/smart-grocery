import TableColumnConfig, { ObjectTableProps } from "@/shared/components/table/TableColumnConfig";
import type { ColumnsConfigType } from "@/shared/components/table/handleColumnSelector";
import { buildFileUrl } from "@/shared/utils/url.util";
import type { Recipe } from "../recipe.model";

interface RecipeTableProps extends ObjectTableProps {
  dataSource: Recipe[];
}

export const RecipeTable: React.FC<RecipeTableProps> = (props) => {
  const columns: ColumnsConfigType<Recipe> = [
    {
      title: "Ảnh", dataIndex: "imageUrl", key: "imageUrl", width: 80, align: "center",
      render: (value: string | null) => value
        ? <img src={buildFileUrl(value)} alt="" loading="lazy" className="mx-auto h-10 w-14 rounded object-cover" />
        : "--",
    },
    { title: "Mã công thức", dataIndex: "code", key: "code", width: 150 },
    { title: "Tên công thức", dataIndex: "name", key: "name", width: 220 },
    { title: "Mô tả", dataIndex: "description", key: "description", width: 240, render: (value: string | null) => value || "--" },
    { title: "Sơ chế (phút)", dataIndex: "prepTimeMinutes", key: "prepTimeMinutes", width: 130, align: "right", render: (value: number | null) => value ?? "--" },
    { title: "Nấu (phút)", dataIndex: "cookTimeMinutes", key: "cookTimeMinutes", width: 120, align: "right", render: (value: number | null) => value ?? "--" },
    { title: "Khẩu phần", dataIndex: "servings", key: "servings", width: 100, align: "right" },
    { title: "Phổ biến", dataIndex: "isPopular", key: "isPopular", width: 110, align: "center", render: (value: boolean) => value ? "Có" : "Không" },
  ];

  return <TableColumnConfig columns={columns} {...props} itemName="công thức" tableKey="recipe" />;
};
