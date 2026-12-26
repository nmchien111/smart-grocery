import React, { useEffect, useMemo, useState } from "react";
import { Alert, App, Button, Card, Empty, Skeleton, Typography } from "antd";
import AddButton from "@/shared/components/button/AddButton";
import { SearchInput } from "@/shared/components/input";
import { usePageState } from "@/shared/hooks/usePageState";
import { useHouseholdStore } from "@/modules/household/household.store";
import { useGlobalData } from "@/shared/hooks/useGlobalData";
import { ShoppingList, ShoppingListItem } from "./shoppingList.model";
import { useShoppingListStore } from "./shoppingList.store";
import {
  AddUpdateShoppingListModal,
  ShoppingListCardBase,
  ShoppingListDetailDrawer,
} from "./components";

export const ShoppingListPage: React.FC = () => {
  const { modal, message } = App.useApp();
  const { ownHousehold } = useHouseholdStore();
  const { currentHousehold } = useGlobalData();
  const activeHouseholdId = currentHousehold?.id ?? ownHousehold?.id;

  const [selectedListId, setSelectedListId] = useState<string | null>(null);
  const [selectedListSnapshot, setSelectedListSnapshot] = useState<ShoppingList | null>(null);

  const { keyword, page, size, filter, reload, open, setOpen, rowData, setRowData, pageAction } =
    usePageState<ShoppingList>();

  const { data, errors, loading, creating, updating, pagination, create, update, remove } =
    useShoppingListStore(
      {
        householdId: activeHouseholdId,
        keyword,
        page,
        size,
        reload,
        ...filter,
      },
      () => pageAction.handleClose(),
    );

  const selectedList = useMemo(() => {
    if (!selectedListId) return null;
    return data?.find((item) => item.id === selectedListId) ?? selectedListSnapshot;
  }, [data, selectedListId, selectedListSnapshot]);

  useEffect(() => {
    if (!selectedListId || !data?.length) return;
    const matched = data.find((item) => item.id === selectedListId);
    if (matched) setSelectedListSnapshot(matched);
  }, [data, selectedListId]);

  const handleSelectList = (list: ShoppingList) => {
    setSelectedListId(list.id);
    setSelectedListSnapshot(list);
  };

  const handleCloseDrawer = () => {
    setSelectedListId(null);
    setSelectedListSnapshot(null);
  };

  const handleOpenAddModal = create
    ? () => {
        setRowData(undefined);
        setOpen(true);
      }
    : undefined;

  const handleOpenUpdate = update
    ? (record: ShoppingList) => {
        setRowData(record);
        setOpen(true);
      }
    : undefined;

  const handleDelete = remove
    ? (record: ShoppingList) => {
        modal.confirm({
          title: "Xóa danh sách đi chợ",
          content: `Bạn có chắc chắn muốn xóa danh sách "${record.name}"?`,
          okText: "Xóa",
          cancelText: "Hủy",
          okButtonProps: { danger: true },
          onOk: () => {
            remove(record.id);
            if (selectedListId === record.id) {
              handleCloseDrawer();
            }
          },
        });
      }
    : undefined;

  // Placeholder cho bước tiếp theo: nối API/store của ShoppingListItem
  const handleTogglePurchased = (item: ShoppingListItem) => {
    message.info(`Đổi trạng thái mua: ${item.ingredient?.name || item.id}`);
  };

  const handleAddItem = () => {
    message.info("Mở modal thêm món vào danh sách (bước tiếp theo)");
  };

  const handleEditItem = (item: ShoppingListItem) => {
    message.info(`Sửa món: ${item.ingredient?.name || item.id}`);
  };

  const handleImportToFridge = () => {
    message.info("Nhập các món đã mua vào tủ lạnh (bước tiếp theo)");
  };

  return (
    <div className="min-h-full w-full bg-slate-50 dark:bg-slate-950 pb-24 px-3 pt-3 space-y-3">
      <div className="flex items-center justify-between gap-2">
        <Typography.Title level={4} className="!mb-0">
          Đi chợ
        </Typography.Title>
        {activeHouseholdId && <AddButton onOpenAdd={handleOpenAddModal} />}
      </div>

      {activeHouseholdId && (
        <SearchInput
          value={keyword}
          onSearch={pageAction.handleSearch}
          placeholder="Tìm danh sách đi chợ..."
        />
      )}

      {!activeHouseholdId && !loading && (
        <Card className="rounded-2xl border-slate-200 dark:border-slate-800 dark:bg-slate-900 py-6">
          <Empty
            image={Empty.PRESENTED_IMAGE_SIMPLE}
            description="Bạn chưa thuộc hộ gia đình nào để tạo danh sách đi chợ."
          />
        </Card>
      )}

      {activeHouseholdId && loading && (
        <div className="space-y-2.5">
          {[1, 2, 3].map((idx) => (
            <Card key={idx} className="rounded-2xl">
              <Skeleton active paragraph={{ rows: 1 }} />
            </Card>
          ))}
        </div>
      )}

      {activeHouseholdId && !loading && errors?.length > 0 && (
        <Alert
          type="error"
          showIcon
          className="rounded-2xl"
          message="Không thể tải danh sách đi chợ"
          description={errors[0]?.message}
          action={
            <Button size="small" onClick={() => pageAction.handleReload()}>
              Thử lại
            </Button>
          }
        />
      )}

      {activeHouseholdId &&
        !loading &&
        !errors?.length &&
        (data?.length ? (
          <div className="space-y-2.5">
            {data.map((list) => (
              <ShoppingListCardBase
                key={list.id}
                item={list}
                selected={selectedListId === list.id}
                onClick={handleSelectList}
                onEdit={handleOpenUpdate}
                onDelete={handleDelete}
              />
            ))}
            {pagination?.totalRecords && pagination.totalRecords > data.length ? (
              <div className="pt-1 text-center text-xs text-slate-500">
                Hiển thị {data.length} / {pagination.totalRecords} danh sách
              </div>
            ) : null}
          </div>
        ) : (
          <Card className="rounded-2xl border-slate-200 dark:border-slate-800 dark:bg-slate-900 py-8">
            <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description="Chưa có danh sách đi chợ nào">
              {handleOpenAddModal && (
                <Button type="primary" onClick={handleOpenAddModal} className="rounded-xl">
                  Tạo danh sách đầu tiên
                </Button>
              )}
            </Empty>
          </Card>
        ))}

      <ShoppingListDetailDrawer
        open={!!selectedListId}
        list={selectedList}
        onClose={handleCloseDrawer}
        onTogglePurchased={handleTogglePurchased}
        onAddItem={handleAddItem}
        onEditItem={handleEditItem}
        onImportToFridge={handleImportToFridge}
      />

      <AddUpdateShoppingListModal
        open={open}
        errors={errors}
        loading={creating || updating}
        editData={rowData}
        householdId={activeHouseholdId}
        onAdd={create}
        onEdit={update}
        onClose={pageAction.handleClose}
      />
    </div>
  );
};
