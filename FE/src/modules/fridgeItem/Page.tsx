import { useEffect, useMemo, useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Alert, App, Button, Empty, Pagination, Segmented, Skeleton, Typography } from "antd";
import { putData } from "@/shared/api/apiClient";
import { apiEndpoint } from "@/shared/constants/apiEndpoint";
import { StorageLocationEnum } from "@/shared/constants/enum";
import { useGlobalData } from "@/shared/hooks/useGlobalData";
import { checkPermission } from "@/shared/utils/permission.util";
import { useHouseholdStore } from "@/modules/household";
import { FRIDGE_STORAGE_LOCATION_META, FRIDGE_STORAGE_TABS, FridgeItem } from "./fridgeItem.model";
import { useFridgeItemStore } from "./fridgeItem.store";
import { FridgeItemCard } from "./components/Card";
import { FridgeItemDetailModal } from "./components/DetailModal";
import { ConsumeFridgeItemModal } from "./components/ConsumeFridgeItemModal";

const PAGE_SIZE = 20;

export function FridgeItemPage() {
  const { message } = App.useApp();
  const queryClient = useQueryClient();

  const [page, setPage] = useState(1);
  const [activeLocation, setActiveLocation] = useState<StorageLocationEnum>(
    StorageLocationEnum.FRIDGE,
  );
  const [selectedItemId, setSelectedItemId] = useState<string | null>(null);
  const [selectedItemSnapshot, setSelectedItemSnapshot] = useState<FridgeItem | null>(null);
  const [consumingItem, setConsumingItem] = useState<FridgeItem | null>(null);

  const { info, permissions, currentHousehold } = useGlobalData();
  const canRead = checkPermission(permissions, "fridgeItem", "read");
  const canUpdate = checkPermission(permissions, "fridgeItem", "update");
  const { ownHousehold } = useHouseholdStore();
  const householdId = currentHousehold?.id ?? ownHousehold?.id;

  const isQueryLocked = !info?.id || !householdId || !canRead;

  const fridgeStore = useFridgeItemStore({
    householdId,
    location: activeLocation,
    page,
    size: PAGE_SIZE,
    isLocked: isQueryLocked,
  });

  useEffect(() => {
    setPage(1);
    setSelectedItemId(null);
    setSelectedItemSnapshot(null);
    setConsumingItem(null);
  }, [householdId]);

  const items = fridgeStore.data;
  const totalRecords = fridgeStore.pagination?.totalRecords ?? 0;
  const hasQueryError =
    !fridgeStore.loading && !fridgeStore.isSuccess && fridgeStore.errors.length > 0;

  const selectedItem = useMemo(() => {
    if (!selectedItemId) return null;
    return items.find((item) => item.id === selectedItemId) ?? selectedItemSnapshot;
  }, [items, selectedItemId, selectedItemSnapshot]);

  const moveLocationMutation = useMutation({
    mutationFn: async (payload: { item: FridgeItem; nextLocation: StorageLocationEnum }) => {
      return await putData(`${apiEndpoint.fridgeItem.base}/${payload.item.id}`, {
        householdId,
        location: payload.nextLocation,
      });
    },
    onSuccess: (_res, variables) => {
      const nextLabel = FRIDGE_STORAGE_LOCATION_META[variables.nextLocation].label;
      message.success(`Đã chuyển sang ${nextLabel}`);
      setSelectedItemId(null);
      setSelectedItemSnapshot(null);
      queryClient.invalidateQueries({ queryKey: ["fridgeItems"] });
    },
    onError: (err) => {
      message.error(err instanceof Error ? err.message : "Chuyển vị trí thất bại");
    },
  });

  const handleOpenDetail = (item: FridgeItem) => {
    setSelectedItemId(item.id);
    setSelectedItemSnapshot(item);
  };

  const handleCloseDetail = () => {
    setSelectedItemId(null);
    setSelectedItemSnapshot(null);
  };

  const handleOpenConsume = (item: FridgeItem) => {
    if (!canUpdate) {
      message.warning("Bạn không có quyền cập nhật kho.");
      return;
    }
    setConsumingItem(item);
  };

  const handleConfirmConsume = (item: FridgeItem, quantity: number) => {
    fridgeStore.consume(
      { id: item.id, quantity },
      {
        onSuccess: () => {
          const remaining = Number(item.quantity) - quantity;
          if (remaining <= 0) {
            message.info("Đã dùng hết lô thực phẩm");
          }
          if (selectedItemId === item.id) {
            setSelectedItemId(null);
            setSelectedItemSnapshot(null);
          }
          setConsumingItem(null);
        },
        onError: (err: unknown) => {
          message.error(err instanceof Error ? err.message : "Cập nhật lượng dùng thất bại");
        },
      },
    );
  };

  const handleMoveLocation = (item: FridgeItem, nextLocation: StorageLocationEnum) => {
    if (!householdId || item.location === nextLocation) return;
    if (!canUpdate) {
      message.warning("Bạn không có quyền chuyển vị trí thực phẩm.");
      return;
    }
    moveLocationMutation.mutate({ item, nextLocation });
  };

  const handleRetry = () => {
    queryClient.invalidateQueries({ queryKey: ["fridgeItems"] });
  };

  return (
    <div className="min-h-full w-full bg-slate-50 dark:bg-slate-950 pb-24 px-3 pt-3 space-y-3">
      <div className="flex items-center justify-between gap-2">
        <Typography.Title level={4} className="!mb-0">
          Tủ lạnh
        </Typography.Title>
      </div>

      {!canRead ? (
        <Alert
          type="warning"
          showIcon
          className="rounded-2xl"
          message="Bạn không có quyền xem kho."
        />
      ) : !householdId ? (
        <Alert
          type="info"
          showIcon
          className="rounded-2xl"
          message="Vui lòng chọn hoặc tạo hộ gia đình để xem tủ lạnh."
        />
      ) : (
        <>
          <Segmented
            block
            value={activeLocation}
            options={FRIDGE_STORAGE_TABS}
            onChange={(value) => {
              setPage(1);
              setActiveLocation(value as StorageLocationEnum);
            }}
            className="rounded-xl p-1"
          />

          {!info?.id || fridgeStore.loading ? (
            <div className="space-y-2.5">
              {[1, 2, 3].map((idx) => (
                <Skeleton key={idx} active paragraph={{ rows: 1 }} />
              ))}
            </div>
          ) : hasQueryError ? (
            <Alert
              type="error"
              showIcon
              className="rounded-2xl"
              message="Không thể tải kho"
              description={fridgeStore.errors[0]?.message}
              action={
                <Button size="small" onClick={handleRetry}>
                  Thử lại
                </Button>
              }
            />
          ) : items.length === 0 ? (
            <Empty
              image={Empty.PRESENTED_IMAGE_SIMPLE}
              description="Chưa có thực phẩm nào ở khu vực này"
            />
          ) : (
            <>
              <div className="space-y-2.5">
                {items.map((item) => (
                  <FridgeItemCard
                    key={item.id}
                    item={item}
                    onClick={handleOpenDetail}
                    onConsume={canUpdate ? handleOpenConsume : undefined}
                  />
                ))}
              </div>

              {totalRecords > PAGE_SIZE && (
                <div className="flex justify-center pt-1">
                  <Pagination
                    current={page}
                    pageSize={PAGE_SIZE}
                    total={totalRecords}
                    showSizeChanger={false}
                    onChange={setPage}
                  />
                </div>
              )}
            </>
          )}
        </>
      )}

      <FridgeItemDetailModal
        open={Boolean(selectedItemId)}
        item={selectedItem}
        moving={moveLocationMutation.isPending}
        onClose={handleCloseDetail}
        onMoveLocation={handleMoveLocation}
        onConsume={canUpdate ? handleOpenConsume : undefined}
      />

      <ConsumeFridgeItemModal
        open={Boolean(consumingItem)}
        item={consumingItem}
        loading={Boolean(fridgeStore.consumeLoading)}
        onClose={() => setConsumingItem(null)}
        onConfirm={handleConfirmConsume}
      />
    </div>
  );
}
