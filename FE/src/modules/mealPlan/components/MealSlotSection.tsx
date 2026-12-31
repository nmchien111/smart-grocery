import { Button, Popconfirm } from "antd";
import { DeleteOutlined, EditOutlined, PlusOutlined } from "@ant-design/icons";
import { Icon } from "@iconify/react";
import { MEAL_SLOT_STYLES, type MealPlanItem, type MealSlotKey } from "../mealPlan.model";

interface MealSlotSectionProps {
  slotKey: MealSlotKey;
  label: string;
  items: MealPlanItem[];
  canCreate: boolean;
  canUpdate: boolean;
  canDelete: boolean;
  deleting?: boolean;
  onAdd: (slotKey: MealSlotKey) => void;
  onEdit: (item: MealPlanItem) => void;
  onDelete: (itemId: string) => void;
}

export function MealSlotSection({
  slotKey,
  label,
  items,
  canCreate,
  canUpdate,
  canDelete,
  deleting,
  onAdd,
  onEdit,
  onDelete,
}: MealSlotSectionProps) {
  const { icon, tone } = MEAL_SLOT_STYLES[slotKey];

  return (
    <section className="rounded-2xl border border-solid border-slate-200 bg-white p-3 dark:border-slate-800 dark:bg-slate-900">
      <div className="flex items-center gap-2.5">
        <span className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-white ${tone}`}>
          <Icon icon={icon} width={20} />
        </span>
        <div className="min-w-0 flex-1">
          <h3 className="m-0 text-sm font-semibold">Bữa {label.toLowerCase()}</h3>
          <div className="text-xs text-slate-500 dark:text-slate-400">
            {items.length ? `${items.length} món` : "Chưa có món"}
          </div>
        </div>
        {canCreate && (
          <Button
            shape="circle"
            icon={<PlusOutlined />}
            aria-label={`Thêm món bữa ${label.toLowerCase()}`}
            onClick={() => onAdd(slotKey)}
            className="!border-0 !bg-emerald-50 !text-emerald-700 dark:!bg-emerald-950/60 dark:!text-emerald-300"
          />
        )}
      </div>
      {items.length > 0 && (
        <div className="mt-3 space-y-2">
          {items.map((item) => (
            <div
              key={item.id}
              className="flex items-center justify-between gap-2 rounded-xl bg-slate-50 p-2.5 dark:bg-slate-950"
            >
              <div className="min-w-0 flex-1">
                <div className="truncate text-sm font-medium text-slate-800 dark:text-slate-100">
                  {item.recipe?.name ?? "Công thức đã xóa"}
                </div>
                <div className="mt-0.5 flex min-w-0 items-center gap-1 text-xs text-slate-500 dark:text-slate-400">
                  <Icon icon="solar:users-group-rounded-linear" width={14} className="shrink-0" />
                  <span className="shrink-0">{item.servings} khẩu phần</span>
                  {item.note && <span className="truncate">· {item.note}</span>}
                </div>
              </div>

              {(canUpdate || canDelete) && (
                <div className="flex shrink-0 items-center gap-1">
                  {canUpdate && (
                    <Button
                      size="small"
                      type="text"
                      icon={<EditOutlined />}
                      aria-label="Sửa món"
                      onClick={() => onEdit(item)}
                    />
                  )}
                  {canDelete && (
                    <Popconfirm
                      title="Xóa món khỏi thực đơn?"
                      onConfirm={() => onDelete(item.id)}
                      okText="Xóa"
                      cancelText="Hủy"
                      okButtonProps={{ danger: true, loading: deleting }}
                    >
                      <Button
                        size="small"
                        type="text"
                        danger
                        icon={<DeleteOutlined />}
                        aria-label="Xóa món"
                      />
                    </Popconfirm>
                  )}
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </section>
  );
}