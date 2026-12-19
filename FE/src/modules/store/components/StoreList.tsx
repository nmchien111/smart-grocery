import { ObjectTableProps } from "@/shared/components/table/TableColumnConfig";
import { StoreCardBase } from "./Card";

export const StoreList: React.FC<ObjectTableProps> = ({ dataSource, onEdit, onDelete }) => {
  return (
    <div className="max-w-6xl mx-auto grid grid-cols-3 gap-6">
      {dataSource.map((item) => (
        <StoreCardBase key={item.id} item={item} onEdit={onEdit} onDelete={onDelete} />
      ))}
    </div>
  );
};
