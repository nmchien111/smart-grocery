import React, { useEffect, useMemo, useState } from "react";
import { Alert, App, Button, Card, ConfigProvider, Empty, Skeleton } from "antd";
import FloatingAddButton from "@/shared/components/button/FloatingAddButton";
import { formatNumber } from "@/shared/utils/number.util";
import { SearchInput } from "@/shared/components/input";
import { DateRangeFilter, type DateRange } from "@/shared/components/input/DateRangeFilter";
import { quickDateRange } from "@/shared/utils/date.util";
import { usePageState } from "@/shared/hooks/usePageState";
import { useHouseholdStore } from "@/modules/household/household.store";
import { useGlobalData } from "@/shared/hooks/useGlobalData";
import { ShoppingList, getItemProgress } from "./shoppingList.model";
import { ShoppingListStatusEnum } from "@/shared/constants/enum";
import { useShoppingListStore } from "./shoppingList.store";
import {
  AddUpdateShoppingListModal,
  ShoppingListCardBase,
  ShoppingListDetailDrawer,
} from "./components";

export const ShoppingListPage: React.FC = () => {
  const { modal } = App.useApp();
  const { ownHousehold } = useHouseholdStore();
  const { currentHousehold } = useGlobalData();
  const activeHouseholdId = currentHousehold?.id ?? ownHousehold?.id;

  const [selectedListId, setSelectedListId] = useState<string | null>(null);
  const [selectedListSnapshot, setSelectedListSnapshot] = useState<ShoppingList | null>(null);
  const [dateRange, setDateRange] = useState<DateRange>(() => quickDateRange("today"));

  const { keyword, page, setPage, size, filter, reload, open, setOpen, rowData, setRowData, pageAction } =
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
        fromDate: dateRange?.[0],
        toDate: dateRange?.[1],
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

  const allListsLoaded = (pagination?.totalRecords ?? 0) <= (data?.length ?? 0);
  const pendingCount = data?.filter((list) => list.status !== ShoppingListStatusEnum.COMPLETED).length ?? 0;
  const spent = data?.reduce((sum, list) => sum + (Number(list.totalAmount) || 0), 0) ?? 0;
  const itemProgress = data?.map(getItemProgress) ?? [];
  const boughtCount = itemProgress.reduce((sum, progress) => sum + (progress?.checked ?? 0), 0);
  const itemCount = itemProgress.reduce((sum, progress) => sum + (progress?.total ?? 0), 0);

  return (
    <ConfigProvider theme={{ token: { colorPrimary: "#047857" } }}>
    <div className="min-h-full w-full bg-slate-50 dark:bg-slate-950 pb-32 md:pb-24 px-3 pt-3 space-y-3">

      {activeHouseholdId && !loading && !errors?.length && Boolean(data?.length) && allListsLoaded && (
        <section className="rounded-3xl bg-gradient-to-br from-emerald-800 to-emerald-600 p-4 text-white shadow-md">
          <div className="flex items-end justify-between gap-3">
            <div className="min-w-0">
              <div className="text-xs text-emerald-100">Việc đi chợ</div>
              <h2 className="m-0 text-xl font-bold text-white">
                {pendingCount ? `${pendingCount} danh sách cần mua` : "Đã mua xong"}
              </h2>
            </div>
            <div className="shrink-0 text-right">
              <div className="text-xs text-emerald-100">Đã chi</div>
              <div className="text-xl font-bold">{formatNumber(spent, 2, ".", ",")}</div>
            </div>
          </div>
          {itemCount > 0 && (
            <div className="mt-3 space-y-1.5">
              <div className="h-2 overflow-hidden rounded-full bg-white/20">
                <div
                  className="h-full rounded-full bg-white"
                  style={{ width: `${(boughtCount / itemCount) * 100}%` }}
                />
              </div>
              <div className="text-xs text-emerald-50">
                Đã mua {boughtCount}/{itemCount} món
              </div>
            </div>
          )}
        </section>
      )}

      {activeHouseholdId && (
        <>
          <DateRangeFilter
            mode="shopping"
            value={dateRange}
            onChange={(range) => {
              setDateRange(range);
              setPage(1);
              handleCloseDrawer();
            }}
          />
        </>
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
                onEdit={list.status === ShoppingListStatusEnum.COMPLETED ? undefined : handleOpenUpdate}
                onDelete={list.status === ShoppingListStatusEnum.COMPLETED ? undefined : handleDelete}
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
            <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description={dateRange || keyword ? "Không có danh sách đi chợ phù hợp" : "Chưa có danh sách đi chợ nào"}>
              {handleOpenAddModal && (
                <Button type="primary" onClick={handleOpenAddModal} className="rounded-xl">
                  Tạo danh sách đầu tiên
                </Button>
              )}
            </Empty>
          </Card>
        ))}

      {activeHouseholdId && (
        <FloatingAddButton title="Tạo danh sách" onOpenAdd={handleOpenAddModal} />
      )}

      <ShoppingListDetailDrawer
        key={selectedListId ?? "no-list"}
        open={!!selectedListId}
        list={selectedList}
        onClose={handleCloseDrawer}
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
    </ConfigProvider>
  );
};
