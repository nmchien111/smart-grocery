import React, { useMemo, useState } from "react";
import {
  Alert,
  Button,
  Checkbox,
  Drawer,
  Empty,
  Pagination,
  Popconfirm,
  Skeleton,
  Typography,
} from "antd";
import { DeleteOutlined } from "@ant-design/icons";
import { Icon } from "@iconify/react";
import { ShoppingList, ShoppingListItem } from "../shoppingList.model";
import { formatNumber } from "@/shared/utils/number.util";
import { useGlobalData } from "@/shared/hooks/useGlobalData";
import {
  useDeleteShoppingListItem,
  useShoppingListItems,
  useUpdateShoppingListItemPurchased,
} from "../shoppingListItem.store";
import { checkPermission } from "@/shared/utils/permission.util";
import { AddShoppingListItemModal } from "./AddShoppingListItemModal";
import { CompleteShoppingListModal } from "./CompleteShoppingListModal";
import { ShoppingListStatusEnum } from "@/shared/constants/enum";

interface ShoppingListDetailDrawerProps {
  open: boolean;
  list: ShoppingList | null;
  onClose: () => void;
}

export const ShoppingListDetailDrawer: React.FC<ShoppingListDetailDrawerProps> = ({
  open,
  list,
  onClose,
}) => {
  const [page, setPage] = useState(1);
  const [addItemOpen, setAddItemOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<ShoppingListItem | null>(null);
  const [completeOpen, setCompleteOpen] = useState(false);
  const size = 20;

  const { info, permissions } = useGlobalData();
  const canUpdateItems = checkPermission(permissions, "shoppingList", "update");
  const canReadIngredients = checkPermission(permissions, "ingredient", "read");
  const canImport = checkPermission(permissions, "fridgeItem", "create");
  const isCompleted = list?.status === ShoppingListStatusEnum.COMPLETED;
  const canEditItem = !isCompleted && canUpdateItems && canReadIngredients;

  const itemsQuery = useShoppingListItems({
    listId: list?.id,
    userId: info?.id,
    householdId: list?.householdId,
    page,
    size,
    enabled: open,
  });

  const totalItemsCount =
    (itemsQuery.data?.pagination as { Records?: number; totalRecords?: number } | undefined)
      ?.Records ??
    itemsQuery.data?.pagination?.totalRecords ??
    0;

  const updatePurchased = useUpdateShoppingListItemPurchased(list?.id);
  const deleteItem = useDeleteShoppingListItem(list?.id);

  const deleteErrorMessage =
    deleteItem.error &&
    typeof deleteItem.error === "object" &&
    "message" in deleteItem.error &&
    typeof deleteItem.error.message === "string"
      ? deleteItem.error.message
      : "Vui lòng thử lại.";

  const sortedItems = useMemo(() => {
    const items = itemsQuery.data?.items ?? [];

    return [...items].sort((a, b) => Number(a.isPurchased) - Number(b.isPurchased));
  }, [itemsQuery.data]);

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
        {updatePurchased.isError && (
          <Alert
            type="error"
            showIcon
            message="Không thể cập nhật trạng thái món. Vui lòng thử lại."
          />
        )}
        {deleteItem.isError && (
          <Alert
            type="error"
            showIcon
            message="Không thể xóa món"
            description={deleteErrorMessage}
          />
        )}
        {!list || !info?.id ? (
          <p>Đang chuẩn bị thông tin danh sách...</p>
        ) : itemsQuery.isLoading ? (
          <Skeleton active paragraph={{ rows: 3 }} />
        ) : itemsQuery.isError ? (
          <Alert
            type="error"
            showIcon
            message="Không thể tải các món trong danh sách"
            action={
              <Button size="small" onClick={() => itemsQuery.refetch()}>
                Thử lại
              </Button>
            }
          />
        ) : itemsQuery.data && sortedItems.length === 0 ? (
          <div className="py-12">
            <Empty
              image={Empty.PRESENTED_IMAGE_SIMPLE}
              description="Chưa có món nào trong danh sách"
            />
          </div>
        ) : itemsQuery.data ? (
          <>
            {sortedItems.map((item) => {
              const name = item.ingredient?.name || "Nguyên liệu";
              const unitName = item.unit?.name || "";

              const qtyText = `${formatNumber(item.quantity, 4, ".", ",")} ${unitName}`.trim();
              const priceText = formatNumber(item.totalPrice ?? 0, 0, ".", ",");
              const isRowBusy = deleteItem.isPending || updatePurchased.isPending;

              return (
                <div
                  key={item.id}
                  role={canEditItem ? "button" : undefined}
                  tabIndex={canEditItem ? 0 : undefined}
                  onClick={() => {
                    if (!canEditItem || isRowBusy) return;
                    setEditingItem(item);
                    setAddItemOpen(true);
                  }}
                  onKeyDown={(event) => {
                    if (!canEditItem || isRowBusy) return;
                    if (event.key === "Enter" || event.key === " ") {
                      event.preventDefault();
                      setEditingItem(item);
                      setAddItemOpen(true);
                    }
                  }}
                  className={`flex items-center gap-3 rounded-xl bg-slate-100 p-3 text-slate-900 dark:bg-slate-800 dark:text-slate-100 ${
                    canEditItem
                      ? "cursor-pointer transition-colors hover:bg-slate-200/80 dark:hover:bg-slate-700/80"
                      : ""
                  }`}
                >
                  <div
                    className="shrink-0"
                    onClick={(e) => e.stopPropagation()}
                    onKeyDown={(e) => e.stopPropagation()}
                  >
                    <Checkbox
                      checked={item.isPurchased}
                      disabled={isCompleted || !canUpdateItems || isRowBusy}
                      onChange={(event) =>
                        updatePurchased.mutate({
                          itemId: item.id,
                          isPurchased: event.target.checked,
                        })
                      }
                      aria-label={`Đánh dấu ${name} đã mua`}
                    />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div
                      className={
                        item.isPurchased ? "text-slate-500 line-through dark:text-slate-400" : ""
                      }
                    >
                      {name}
                    </div>
                    <div className="flex items-center justify-between gap-2 text-sm text-slate-500 dark:text-slate-400">
                      <span className="truncate">{qtyText}</span>
                      <span className="shrink-0 font-medium text-slate-700 dark:text-slate-200">
                        {priceText}
                      </span>
                    </div>
                  </div>
                  <div
                    className="shrink-0"
                    onClick={(e) => e.stopPropagation()}
                    onKeyDown={(e) => e.stopPropagation()}
                  >
                    <Popconfirm
                      title="Xóa món khỏi danh sách?"
                      description={`Bạn có chắc muốn xóa ${name}?`}
                      okText="Xóa"
                      cancelText="Hủy"
                      okButtonProps={{ danger: true }}
                      onConfirm={() =>
                        deleteItem.mutate(item.id, {
                          onSuccess: () => {
                            if (page > 1 && itemsQuery.data?.items.length === 1) setPage(page - 1);
                          },
                        })
                      }
                      disabled={isCompleted || !canUpdateItems || isRowBusy}
                    >
                      <Button
                        type="text"
                        danger
                        icon={<DeleteOutlined />}
                        aria-label={`Xóa ${name}`}
                        loading={deleteItem.isPending && deleteItem.variables === item.id}
                        disabled={isCompleted || !canUpdateItems || isRowBusy}
                      />
                    </Popconfirm>
                  </div>
                </div>
              );
            })}

            <Pagination
              current={page}
              pageSize={size}
              total={totalItemsCount}
              showSizeChanger={false}
              onChange={(nextPage) => setPage(nextPage)}
            />
          </>
        ) : null}
      </div>

      <div className="space-y-1.5 px-1 pt-2 border-t border-slate-200 dark:border-slate-800 text-sm">
        <div className="flex items-center justify-between">
          <span className="text-slate-500 dark:text-slate-400">Tổng mặt hàng</span>
          <Typography.Text strong>{totalItemsCount}</Typography.Text>
        </div>
        <div className="flex items-center justify-between">
          <span className="text-slate-500 dark:text-slate-400">Tổng tiền đã mua</span>
          <Typography.Text strong className="text-base">
            {formatNumber(list?.totalAmount ?? 0, 2, ".", ",")}
          </Typography.Text>
        </div>
      </div>

      {/* Footer action bar */}
      {(!canUpdateItems || !canReadIngredients) && (
        <Alert
          type="warning"
          showIcon
          message="Cần quyền cập nhật danh sách và xem nguyên liệu để thêm món."
        />
      )}
      {!isCompleted && !canImport && (
        <Alert
          type="warning"
          showIcon
          message="Cần quyền tạo thực phẩm trong kho để hoàn thành danh sách."
        />
      )}
      <div className="flex items-center gap-2 pt-2 border-t border-slate-200 dark:border-slate-800">
        <Button
          type="default"
          className="flex-1 rounded-xl h-10"
          icon={<Icon icon="solar:add-circle-linear" width={18} />}
          disabled={isCompleted || !canUpdateItems || !canReadIngredients || !list || !info?.id}
          onClick={() => {
            setEditingItem(null);
            setAddItemOpen(true);
          }}
        >
          Thêm món
        </Button>

        {!isCompleted && (
          <Button
            type="primary"
            className="flex-1 rounded-xl h-10"
            disabled={!canUpdateItems || !canImport || !list || !info?.id}
            onClick={() => setCompleteOpen(true)}
          >
            Hoàn thành
          </Button>
        )}
      </div>
      {list && info?.id && addItemOpen && (
        <AddShoppingListItemModal
          open={addItemOpen}
          listId={list.id}
          userId={info.id}
          item={editingItem}
          onClose={() => setAddItemOpen(false)}
        />
      )}
      {list && info?.id && completeOpen && (
        <CompleteShoppingListModal
          listId={list.id}
          userId={info.id}
          householdId={list.householdId}
          onClose={() => setCompleteOpen(false)}
        />
      )}
    </Drawer>
  );
};
