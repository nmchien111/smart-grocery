import { Card, Tag } from "antd";
import DropdownAction from "@/shared/components/dropdown/ActionMenu";
import { formatNumber } from "@/shared/utils/number.util";
import { Ingredient } from "../ingredient.model";

interface IngredientCardProps {
  item: Ingredient;
  onClick?: (item: Ingredient) => void;
  onEdit?: (item: Ingredient) => void;
  onDelete?: (item: Ingredient) => void;
}

export const IngredientCard: React.FC<IngredientCardProps> = ({
  item,
  onClick,
  onEdit,
  onDelete,
}) => {
  const baseUnit = item.baseUnit?.name;

  return (
    <Card
      onClick={() => onClick?.(item)}
      className="cursor-pointer rounded-2xl transition-shadow hover:shadow-md"
      styles={{ body: { padding: 14 } }}
    >
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0 flex-1">
          <h3 className="m-0 break-words text-base font-semibold">{item.name}</h3>
          <div className="mt-1.5 flex flex-wrap gap-1.5">
            {item.category?.name && (
              <Tag color="blue" className="m-0">
                {item.category.name}
              </Tag>
            )}
          </div>
        </div>
        {/* Also stops clicks from the portal-rendered menu from opening the detail modal */}
        <div onClick={(event) => event.stopPropagation()}>
          <DropdownAction
            onEdit={onEdit ? () => onEdit(item) : undefined}
            onDelete={onDelete ? () => onDelete(item) : undefined}
          />
        </div>
      </div>

      <dl className="mb-0 mt-3 grid grid-cols-2 gap-2 text-sm">
        <div>
          <dt className="text-xs text-slate-500">Đơn vị cơ sở</dt>
          <dd className="m-0 font-medium">{baseUnit || "--"}</dd>
        </div>
        <div>
          <dt className="text-xs text-slate-500">Hạn dùng tham khảo</dt>
          <dd className="m-0 font-medium">
            {item.defaultShelfLifeDays != null ? `${item.defaultShelfLifeDays} ngày` : "--"}
          </dd>
        </div>
      </dl>

      {!!item.units?.length && (
        <p className="mb-0 mt-2 text-xs text-slate-500">
          {item.units
            .map(
              (unit) =>
                `1 ${unit.unit?.name || "--"} = ${formatNumber(unit.conversionRate, 6, ".", ",")} ${baseUnit || ""}`,
            )
            .join(" · ")}
        </p>
      )}
      {item.storageTip && <p className="mb-0 mt-2 line-clamp-2 text-sm">{item.storageTip}</p>}
    </Card>
  );
};
