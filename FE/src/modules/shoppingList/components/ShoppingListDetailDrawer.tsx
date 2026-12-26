import React, { useMemo } from "react";
import { Button, Drawer, Empty, Typography } from "antd";
import { Icon } from "@iconify/react";
import { ShoppingList, ShoppingListItem } from "../shoppingList.model";
import { formatNumber } from "@/shared/utils/number.util";

interface ShoppingListDetailDrawerProps {
  open: boolean;
  list: ShoppingList | null;
  onClose: () => void;
  onTogglePurchased?: (item: ShoppingListItem) => void;
  onAddItem?: () => void;
  onEditItem?: (item: ShoppingListItem) => void;
  onImportToFridge?: () => void;
}

export const ShoppingListDetailDrawer: React.FC<ShoppingListDetailDrawerProps> = ({
  open,
  list,
  onClose,
  onTogglePurchased,
  onAddItem,
  onEditItem,
  onImportToFridge,
}) => {
  const sortedItems = useMemo(() => {
    const items = list?.shoppingListItems ?? [];
    // Món chưa mua lên trên, đã mua xuống dưới
    return [...items].sort((a, b) => Number(a.isPurchased) - Number(b.isPurchased));
  }, [list?.shoppingListItems]);

  const purchasedCount = sortedItems.filter((i) => i.isPurchased).length;

  return (
    <Drawer
      open={open}
      onClose={onClose}
      placement="right"
      width="100%"
      closable={false}
      styles={{
        body: { padding: 16, display: "flex", flexDirection: "column", gap: 16 },
      }}
      className="max-w-lg mx-auto"
    >
      {/* Header giống mẫu */}
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <Typography.Title level={3} className="!mb-0.5 truncate">
            {list?.name || "Danh sách đi chợ"}
          </Typography.Title>
          <p className="m-0 text-sm text-slate-500 dark:text-slate-400">
            {list?.description || "Danh sách mua sắm hằng ngày"}
          </p>
        </div>

        <Button
          shape="circle"
          type="text"
          onClick={onClose}
          icon={<Icon icon="solar:alt-arrow-left-linear" width={22} />}
          className="bg-slate-100 dark:bg-slate-800 shrink-0"
          aria-label="Quay lại"
        />
      </div>

      {/* Checklist items */}
      <div className="flex-1 overflow-y-auto space-y-2.5">
        {sortedItems.length === 0 ? (
          <div className="py-12">
            <Empty
              image={Empty.PRESENTED_IMAGE_SIMPLE}
              description="Chưa có món nào trong danh sách"
            />
          </div>
        ) : (
          sortedItems.map((item) => {
            const name = item.ingredient?.name || "Nguyên liệu";
            const unitName = item.unit?.name || "";
            const qtyText = `${formatNumber(item.quantity, 4, ".", ",")} ${unitName}`.trim();

            return (
              <div
                key={item.id}
                onClick={() => onTogglePurchased?.(item)}
                className="flex items-center gap-3 px-3.5 py-3 rounded-2xl cursor-pointer transition-all bg-slate-100/80 dark:bg-slate-800/80 hover:bg-slate-200/70 dark:hover:bg-slate-800"
              >
                {/* Nút tick tròn */}
                <button
                  type="button"
                  aria-label={item.isPurchased ? "Bỏ đánh dấu đã mua" : "Đánh dấu đã mua"}
                  className={`w-6 h-6 rounded-full flex items-center justify-center shrink-0 transition-colors border-2 ${
                    item.isPurchased
                      ? "bg-amber-400 border-amber-400 text-slate-900"
                      : "bg-transparent border-slate-400 dark:border-slate-500"
                  }`}
                >
                  {item.isPurchased && <Icon icon="solar:check-read-linear" width={14} />}
                </button>

                {/* Tên món + số lượng */}
                <div className="min-w-0 flex-1">
                  <div
                    className={`text-base font-medium truncate ${
                      item.isPurchased
                        ? "line-through text-slate-400 dark:text-slate-500"
                        : "text-slate-900 dark:text-slate-100"
                    }`}
                  >
                    {name}
                  </div>
                  {qtyText && (
                    <div className="text-xs text-slate-500 dark:text-slate-400">{qtyText}</div>
                  )}
                </div>

                {/* Nút thao tác (thay icon 6 chấm nếu chưa làm drag & drop) */}
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    onEditItem?.(item);
                  }}
                  className="p-1 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 shrink-0"
                  aria-label={`Tùy chọn ${name}`}
                >
                  <Icon icon="solar:menu-dots-bold" width={18} />
                </button>
              </div>
            );
          })
        )}
      </div>

      {/* Footer action bar */}
      <div className="flex items-center gap-2 pt-2 border-t border-slate-200 dark:border-slate-800">
        <Button
          type="default"
          className="flex-1 rounded-xl h-10"
          icon={<Icon icon="solar:add-circle-linear" width={18} />}
          onClick={onAddItem}
        >
          Thêm món
        </Button>

        {purchasedCount > 0 && onImportToFridge && (
          <Button type="primary" className="flex-1 rounded-xl h-10" onClick={onImportToFridge}>
            Nhập tủ lạnh ({purchasedCount})
          </Button>
        )}
      </div>
    </Drawer>
  );
};
