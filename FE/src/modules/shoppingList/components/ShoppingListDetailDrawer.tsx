import React, { useMemo, useState } from "react";
import { Alert, Button, Checkbox, Drawer, Empty, Pagination, Popconfirm, Skeleton, Typography } from "antd";
import { DeleteOutlined, EditOutlined } from "@ant-design/icons";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Icon } from "@iconify/react";
import { ShoppingList, ShoppingListItem } from "../shoppingList.model";
import { formatNumber } from "@/shared/utils/number.util";
import { useGlobalData } from "@/shared/hooks/useGlobalData";
import { useShoppingListItems } from "../shoppingListItem.store";
import { checkPermission } from "@/shared/utils/permission.util";
import { deleteData, putData } from "@/shared/api/apiClient";
import { apiEndpoint } from "@/shared/constants/apiEndpoint";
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
  const queryClient = useQueryClient();

  const { info, permissions } = useGlobalData();
  const canUpdateItems = checkPermission(permissions, "shoppingList", "update");
  const canReadIngredients = checkPermission(permissions, "ingredient", "read");
  const canImport = checkPermission(permissions, "fridgeItem", "create");
  const isCompleted = list?.status === ShoppingListStatusEnum.COMPLETED;

  const itemsQuery = useShoppingListItems({
    listId: list?.id,
    userId: info?.id,
    householdId: list?.householdId,
    page,
    size,
    enabled: open,
  });

  const updatePurchased = useMutation({
    mutationFn: ({ itemId, isPurchased }: { itemId: string; isPurchased: boolean }) => {
      if (!list?.id) throw new Error("Thiếu ID danh sách mua sắm");
      return putData<ShoppingListItem>(
        `${apiEndpoint.shoppingList.items(list.id)}/${encodeURIComponent(itemId)}`,
        { isPurchased },
      );
    },
    onSuccess: async () => {
      if (!list?.id) return;
      await queryClient.invalidateQueries({
        queryKey: ["shoppingListItems", { listId: list.id }],
      });
    },
  });

  const deleteItem = useMutation({
    mutationFn: (itemId: string) => {
      if (!list?.id) throw new Error("Thiếu ID danh sách mua sắm");
      return deleteData<void>(
        `${apiEndpoint.shoppingList.items(list.id)}/${encodeURIComponent(itemId)}`,
      );
    },
    onSuccess: async () => {
      if (!list?.id) return;
      if (page > 1 && itemsQuery.data?.items.length === 1) setPage(page - 1);
      await queryClient.invalidateQueries({
        queryKey: ["shoppingListItems", { listId: list.id }],
      });
    },
  });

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
          <Alert type="error" showIcon message="Không thể xóa món" description={deleteErrorMessage} />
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

              return (
                <div
                  key={item.id}
                  className="flex items-center gap-3 rounded-xl bg-slate-100 p-3 text-slate-900 dark:bg-slate-800 dark:text-slate-100"
                >
                  <Checkbox
                    checked={item.isPurchased}
                    disabled={isCompleted || !canUpdateItems || updatePurchased.isPending || deleteItem.isPending}
                    onChange={(event) =>
                      updatePurchased.mutate({
                        itemId: item.id,
                        isPurchased: event.target.checked,
                      })
                    }
                    aria-label={`Đánh dấu ${name} đã mua`}
                  />
                  <div className="min-w-0 flex-1">
                    <div
                      className={
                        item.isPurchased ? "text-slate-500 line-through dark:text-slate-400" : ""
                      }
                    >
                      {name}
                    </div>
                    <div className="text-sm text-slate-500 dark:text-slate-400">{qtyText}</div>
                  </div>
                  <Button
                    type="text"
                    icon={<EditOutlined />}
                    aria-label={`Sửa ${name}`}
                    disabled={isCompleted || !canUpdateItems || !canReadIngredients || deleteItem.isPending || updatePurchased.isPending}
                    onClick={() => {
                      setEditingItem(item);
                      setAddItemOpen(true);
                    }}
                  />
                  <Popconfirm
                    title="Xóa món khỏi danh sách?"
                    description={`Bạn có chắc muốn xóa ${name}?`}
                    okText="Xóa"
                    cancelText="Hủy"
                    okButtonProps={{ danger: true }}
                    onConfirm={() => deleteItem.mutate(item.id)}
                    disabled={isCompleted || !canUpdateItems || deleteItem.isPending || updatePurchased.isPending}
                  >
                    <Button
                      type="text"
                      danger
                      icon={<DeleteOutlined />}
                      aria-label={`Xóa ${name}`}
                      loading={deleteItem.isPending && deleteItem.variables === item.id}
                      disabled={isCompleted || !canUpdateItems || deleteItem.isPending || updatePurchased.isPending}
                    />
                  </Popconfirm>
                </div>
              );
            })}

            <Pagination
              current={page}
              pageSize={size}
              total={itemsQuery.data.pagination.totalRecords}
              showSizeChanger={false}
              onChange={(nextPage) => setPage(nextPage)}
            />
          </>
        ) : null}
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
        <Alert type="warning" showIcon message="Cần quyền tạo thực phẩm trong kho để hoàn thành danh sách." />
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
          <Button type="primary" className="flex-1 rounded-xl h-10" disabled={!canUpdateItems || !canImport || !list || !info?.id} onClick={() => setCompleteOpen(true)}>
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
