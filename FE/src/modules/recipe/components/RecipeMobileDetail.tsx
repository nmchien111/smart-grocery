import React from "react";
import { Button, Drawer, Tag } from "antd";
import { Icon } from "@iconify/react";
import { formatQuantity } from "@/shared/utils/number.util";
import { buildFileUrl } from "@/shared/utils/url.util";
import { getSteps, getTotalMinutes, type Recipe } from "../recipe.model";

interface RecipeMobileDetailProps {
  data?: Recipe;
  open: boolean;
  onClose: () => void;
  onEdit?: (recipe: Recipe) => void;
  onDelete?: (recipe: Recipe) => void;
}

export const RecipeMobileDetail: React.FC<RecipeMobileDetailProps> = ({
  data,
  open,
  onClose,
  onEdit,
  onDelete,
}) => {
  if (!data) return null;
  const minutes = getTotalMinutes(data);

  return (
    <Drawer
      open={open}
      onClose={onClose}
      width="100%"
      closable={false}
      destroyOnClose
      styles={{ body: { padding: 0 } }}
    >
      <div className="sticky top-0 z-10 flex items-center justify-between bg-panel px-2 py-2">
        <Button type="text" aria-label="Quay lại" icon={<Icon icon="solar:arrow-left-linear" width={22} />} onClick={onClose} />
        <span className="flex gap-1">
          {onEdit && (
            <Button type="text" aria-label="Sửa công thức" icon={<Icon icon="solar:pen-linear" width={20} />} onClick={() => onEdit(data)} />
          )}
          {onDelete && (
            <Button type="text" danger aria-label="Xóa công thức" icon={<Icon icon="solar:trash-bin-trash-linear" width={20} />} onClick={() => onDelete(data)} />
          )}
        </span>
      </div>

      {data.imageUrl && (
        <img src={buildFileUrl(data.imageUrl)} alt={data.name} className="block aspect-[4/3] w-full object-cover" />
      )}

      <div className="space-y-5 px-4 pt-4 pb-8">
        <div className="space-y-2">
          <h1 className="m-0 text-xl font-bold">{data.name}</h1>
          {data.description && <p className="m-0 text-sm text-secondary">{data.description}</p>}
          <div className="flex flex-wrap gap-2">
            {minutes > 0 && <Tag color="green" bordered={false} className="m-0 rounded-full">{minutes} phút</Tag>}
            <Tag color="green" bordered={false} className="m-0 rounded-full">{data.servings} người ăn</Tag>
            {data.isPopular && <Tag color="gold" bordered={false} className="m-0 rounded-full">Phổ biến</Tag>}
          </div>
        </div>

        <section className="space-y-2">
          <h2 className="m-0 text-base font-semibold">Nguyên liệu</h2>
          <ul className="m-0 list-none rounded-2xl border border-solid border-slate-200 px-3 py-1 dark:border-slate-800">
            {data.ingredients?.map((item, index) => (
              <li
                key={item.id ?? index}
                className="flex items-center justify-between gap-3 border-0 border-b border-solid border-slate-100 py-2 text-sm last:border-b-0 dark:border-slate-800"
              >
                <span className="min-w-0">
                  {item.ingredient?.name || "Nguyên liệu"}
                  {item.isOptional && <span className="text-secondary"> (tùy chọn)</span>}
                </span>
                <span className="shrink-0 font-semibold">
                  {formatQuantity(Number(item.quantity))} {item.unit?.name || ""}
                </span>
              </li>
            ))}
          </ul>
        </section>

        <section className="space-y-3">
          <h2 className="m-0 text-base font-semibold">Cách làm</h2>
          <ol className="m-0 list-none space-y-3 p-0">
            {getSteps(data.instructions || "").map((step, index) => (
              <li key={index} className="flex gap-3 text-sm">
                <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-emerald-100 text-xs font-bold text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300">
                  {index + 1}
                </span>
                <span className="min-w-0 break-words pt-0.5">{step}</span>
              </li>
            ))}
          </ol>
        </section>
      </div>
    </Drawer>
  );
};
