import { useEffect, useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Alert, App, Button, Empty, Pagination, Segmented, Skeleton, Typography } from "antd";
import { getData, putData } from "@/shared/api/apiClient";
import { apiEndpoint } from "@/shared/constants/apiEndpoint";
import { StorageLocationEnum } from "@/shared/constants/enum";
import { useGlobalData } from "@/shared/hooks/useGlobalData";
import { checkPermission } from "@/shared/utils/permission.util";
import { useHouseholdStore } from "@/modules/household";
import { FRIDGE_STORAGE_LOCATION_META, FRIDGE_STORAGE_TABS, FridgeItem } from "./fridgeItem.model";
import { FridgeItemCard } from "./components/Card";
import { FridgeItemDetailModal } from "./components/DetailModal";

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

  const { info, permissions, currentHousehold } = useGlobalData();
  const canRead = checkPermission(permissions, "fridgeItem", "read");
  const { ownHousehold } = useHouseholdStore();
  const householdId = currentHousehold?.id ?? ownHousehold?.id;

  useEffect(() => {
    setPage(1);
    setSelectedItemId(null);
    setSelectedItemSnapshot(null);
  }, [householdId]);

  const query = useQuery({
    queryKey: ["fridgeItems", info?.id, householdId, activeLocation, page],
    enabled: Boolean(info?.id && householdId && canRead),
    queryFn: async () => {
      const response = await getData<FridgeItem[]>(apiEndpoint.fridgeItem.base, {
        householdId,
        location: activeLocation,
        page,
        size: PAGE_SIZE,
      });

      if (!Array.isArray(response.data) || !response.pagination) {
        throw new Error("Dữ liệu kho không hợp lệ");
      }

      return { items: response.data, pagination: response.pagination };
    },
  });

  const selectedItem = useMemo(() => {
    if (!selectedItemId) return null;
    return query.data?.items.find((item) => item.id === selectedItemId) ?? selectedItemSnapshot;
  }, [query.data?.items, selectedItemId, selectedItemSnapshot]);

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

  const handleConsume = (item: FridgeItem) => {
    message.info(`Mở modal xuất kho FEFO cho: ${item.ingredient?.name || item.id}`);
  };

  const handleMoveLocation = (item: FridgeItem, nextLocation: StorageLocationEnum) => {
    if (!householdId || item.location === nextLocation) return;
    moveLocationMutation.mutate({ item, nextLocation });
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

          {!info?.id || query.isLoading ? (
            <div className="space-y-2.5">
              {[1, 2, 3].map((idx) => (
                <Skeleton key={idx} active paragraph={{ rows: 1 }} />
              ))}
            </div>
          ) : query.isError ? (
            <Alert
              type="error"
              showIcon
              className="rounded-2xl"
              message="Không thể tải kho"
              description={query.error instanceof Error ? query.error.message : undefined}
              action={
                <Button size="small" onClick={() => query.refetch()}>
                  Thử lại
                </Button>
              }
            />
          ) : query.data && query.data.items.length === 0 ? (
            <Empty
              image={Empty.PRESENTED_IMAGE_SIMPLE}
              description="Chưa có thực phẩm nào ở khu vực này"
            />
          ) : query.data ? (
            <>
              <div className="space-y-2.5">
                {query.data.items.map((item) => (
                  <FridgeItemCard
                    key={item.id}
                    item={item}
                    onClick={handleOpenDetail}
                    onConsume={handleConsume}
                  />
                ))}
              </div>

              {query.data.pagination.totalRecords > PAGE_SIZE && (
                <div className="flex justify-center pt-1">
                  <Pagination
                    current={page}
                    pageSize={PAGE_SIZE}
                    total={query.data.pagination.totalRecords}
                    showSizeChanger={false}
                    onChange={setPage}
                  />
                </div>
              )}
            </>
          ) : null}
        </>
      )}

      <FridgeItemDetailModal
        open={Boolean(selectedItemId)}
        item={selectedItem}
        moving={moveLocationMutation.isPending}
        onClose={handleCloseDetail}
        onMoveLocation={handleMoveLocation}
        onConsume={handleConsume}
      />
    </div>
  );
}
