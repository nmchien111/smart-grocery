import { useEffect, useMemo, useRef, useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Alert, App, Button, ConfigProvider, Empty, Input, Pagination, Skeleton } from "antd";
import { HistoryOutlined, SearchOutlined } from "@ant-design/icons";
import { Icon } from "@iconify/react";
import { useNavigate } from "react-router-dom";
import { putData } from "@/shared/api/apiClient";
import { apiEndpoint } from "@/shared/constants/apiEndpoint";
import { StorageLocationEnum } from "@/shared/constants/enum";
import { privateRoutesName } from "@/shared/constants/routerName";
import { useGlobalData } from "@/shared/hooks/useGlobalData";
import { checkPermission } from "@/shared/utils/permission.util";
import { useHouseholdStore } from "@/modules/household";
import {
  canWithdrawFridgeItem,
  FRIDGE_STORAGE_LOCATION_META,
  FRIDGE_STORAGE_TABS,
  FridgeItem,
  WasteFridgeItemPayload,
} from "./fridgeItem.model";
import { useFridgeItemStore } from "./fridgeItem.store";
import { FridgeItemCard, getExpiringLots } from "./components/Card";
import { FridgeItemDetailModal } from "./components/DetailModal";
import { ConsumeFridgeItemModal } from "./components/ConsumeFridgeItemModal";
import { WasteFridgeItemModal } from "./components/WasteFridgeItemModal";

const PAGE_SIZE = 20;

export function FridgeItemPage() {
  const { message } = App.useApp();
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const [page, setPage] = useState(1);
  const [activeLocation, setActiveLocation] = useState<StorageLocationEnum>(
    StorageLocationEnum.FRIDGE,
  );
  const [searchText, setSearchText] = useState("");
  const [keyword, setKeyword] = useState("");
  const [selectedItemId, setSelectedItemId] = useState<string | null>(null);
  const [selectedItemSnapshot, setSelectedItemSnapshot] = useState<FridgeItem | null>(null);
  const [consumingItem, setConsumingItem] = useState<FridgeItem | null>(null);
  const [wastingItem, setWastingItem] = useState<FridgeItem | null>(null);
  const [wasteError, setWasteError] = useState<string | null>(null);
  const wasteSubmitting = useRef(false);

  const { info, permissions, currentHousehold } = useGlobalData();
  const canRead = checkPermission(permissions, "fridgeItem", "read");
  const canReadHistory = checkPermission(permissions, "inventoryTransaction", "read");
  const canUpdate = checkPermission(permissions, "fridgeItem", "update");
  const { ownHousehold } = useHouseholdStore();
  const householdId = currentHousehold?.id ?? ownHousehold?.id;

  const isQueryLocked = !info?.id || !householdId || !canRead;

  const fridgeStore = useFridgeItemStore({
    householdId,
    location: activeLocation,
    page,
    size: PAGE_SIZE,
    keyword: keyword || undefined,
    isLocked: isQueryLocked,
  });

  useEffect(() => {
    const nextKeyword = searchText.trim();
    if (nextKeyword === keyword) return;
    const timer = setTimeout(() => {
      setPage(1);
      setKeyword(nextKeyword);
    }, 400);
    return () => clearTimeout(timer);
  }, [searchText, keyword]);

  useEffect(() => {
    setSearchText("");
    setKeyword("");
    setPage(1);
    setSelectedItemId(null);
    setSelectedItemSnapshot(null);
    setConsumingItem(null);
    setWastingItem(null);
    setWasteError(null);
  }, [householdId]);

  const items = fridgeStore.data;
  const totalRecords = fridgeStore.pagination?.totalRecords ?? 0;
  const lastPage = Math.max(1, Math.ceil(totalRecords / PAGE_SIZE));
  const isPageOutOfRange =
    fridgeStore.isSuccess && fridgeStore.pagination?.currentPage === page && page > lastPage;
  const hasQueryError =
    !fridgeStore.loading && !fridgeStore.isSuccess && fridgeStore.errors.length > 0;

  useEffect(() => {
    if (isPageOutOfRange) setPage((current) => Math.min(current, lastPage));
  }, [isPageOutOfRange, lastPage]);

  const selectedItem = useMemo(() => {
    if (!selectedItemId) return null;
    return items.find((item) => item.id === selectedItemId) ?? selectedItemSnapshot;
  }, [items, selectedItemId, selectedItemSnapshot]);
  const wasteItem = wastingItem
    ? (items.find((item) => item.id === wastingItem.id) ?? wastingItem)
    : null;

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
    if (!canWithdrawFridgeItem(item)) {
      message.warning("Lô thực phẩm không còn để sử dụng.");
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

  const handleOpenWaste = (item: FridgeItem) => {
    if (!canUpdate || !canWithdrawFridgeItem(item)) return;
    setWasteError(null);
    setWastingItem(item);
  };

  const handleConfirmWaste = (payload: WasteFridgeItemPayload) => {
    if (wasteSubmitting.current) return;
    if (
      !canUpdate ||
      !wasteItem ||
      wasteItem.id !== payload.id ||
      !canWithdrawFridgeItem(wasteItem)
    ) {
      setWasteError("Lô thực phẩm không còn khả dụng hoặc bạn không có quyền cập nhật kho.");
      return;
    }
    wasteSubmitting.current = true;
    setWasteError(null);
    fridgeStore.waste(payload, {
      onSuccess: () => {
        if (selectedItemId === payload.id) {
          setSelectedItemId(null);
          setSelectedItemSnapshot(null);
        }
        setWastingItem(null);
      },
      onError: (error: unknown) => {
        const description =
          typeof error === "object" &&
          error !== null &&
          "message" in error &&
          typeof error.message === "string" &&
          error.message
            ? error.message
            : "Không thể ghi nhận lãng phí. Vui lòng thử lại.";
        setWasteError(description);
        void queryClient.invalidateQueries({ queryKey: ["fridgeItems"] });
      },
      onSettled: () => {
        wasteSubmitting.current = false;
      },
    });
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

  const locationLabel = FRIDGE_STORAGE_LOCATION_META[activeLocation].label.toLowerCase();
  const isListReady =
    Boolean(info?.id) && !fridgeStore.loading && !isPageOutOfRange && !hasQueryError;
  // Chỉ đếm lô cần dùng sớm khi trang hiện tại chứa toàn bộ ngăn
  const urgentCount =
    !keyword && totalRecords <= PAGE_SIZE ? getExpiringLots(items).length : 0;

  return (
    <ConfigProvider theme={{ token: { colorPrimary: "#047857" } }}>
    <div className="min-h-full w-full bg-slate-50 dark:bg-slate-950 pb-24 px-3 pt-3 space-y-3 md:px-6 md:pt-5">
      <section className="rounded-3xl bg-gradient-to-br from-emerald-800 to-emerald-600 p-4 text-white shadow-md">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <div className="text-xs text-emerald-100">Kho thực phẩm</div>
            <h2 className="m-0 text-xl font-bold text-white">
              {canRead && householdId && isListReady
                ? `${totalRecords} lô trong ${locationLabel}`
                : "Tủ lạnh"}
            </h2>
            {canRead && householdId && isListReady && urgentCount > 0 && (
              <div className="mt-1 inline-flex items-center gap-1 rounded-full bg-amber-100 px-2.5 py-0.5 text-xs font-semibold text-amber-900">
                <Icon icon="solar:danger-triangle-linear" width={14} />
                {urgentCount} lô cần dùng sớm hoặc đã hết hạn
              </div>
            )}
          </div>
          {canReadHistory && (
            <Button
              shape="round"
              icon={<HistoryOutlined />}
              className="shrink-0 !border-0 !bg-white !text-emerald-800"
              onClick={() => navigate(privateRoutesName.inventories.inventoryTransaction)}
            >
              Lịch sử
            </Button>
          )}
        </div>

        {canRead && householdId && (
          <div
            className="mt-3 flex max-w-md rounded-2xl bg-black/20 p-1"
            role="group"
            aria-label="Khu vực lưu trữ"
          >
            {FRIDGE_STORAGE_TABS.map((tab) => {
              const active = activeLocation === tab.value;
              return (
                <button
                  key={tab.value}
                  type="button"
                  aria-pressed={active}
                  onClick={() => {
                    setPage(1);
                    setActiveLocation(tab.value);
                  }}
                  className={`flex flex-1 cursor-pointer flex-col items-center gap-0.5 rounded-xl border-0 px-2 py-2 text-xs font-semibold transition ${
                    active ? "bg-white text-emerald-800" : "bg-transparent text-white hover:bg-white/15"
                  }`}
                >
                  <Icon icon={FRIDGE_STORAGE_LOCATION_META[tab.value].icon} width={20} />
                  {tab.label}
                </button>
              );
            })}
          </div>
        )}
      </section>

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
          <Input
            allowClear
            size="large"
            maxLength={100}
            prefix={<SearchOutlined className="text-slate-400" />}
            placeholder={`Tìm trong ${locationLabel}`}
            value={searchText}
            onChange={(event) => setSearchText(event.target.value)}
            className="!rounded-full"
          />

          {!info?.id || fridgeStore.loading || isPageOutOfRange ? (
            <div className="grid grid-cols-2 gap-2.5">
              {[1, 2, 3, 4].map((idx) => (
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
            <div className="rounded-2xl border border-solid border-slate-200 bg-white py-6 dark:border-slate-800 dark:bg-slate-900">
              <Empty
                image={Empty.PRESENTED_IMAGE_SIMPLE}
                description={
                  keyword
                    ? `Không tìm thấy "${keyword}" ở khu vực này`
                    : "Chưa có thực phẩm nào ở khu vực này"
                }
              />
            </div>
          ) : (
            <>
              <div className="grid grid-cols-2 gap-2.5 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-6">
                {items.map((item) => (
                  <FridgeItemCard key={item.id} item={item} onClick={handleOpenDetail} />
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
        onConsume={
          canUpdate && selectedItem && canWithdrawFridgeItem(selectedItem)
            ? handleOpenConsume
            : undefined
        }
        onWaste={
          canUpdate && selectedItem && canWithdrawFridgeItem(selectedItem)
            ? handleOpenWaste
            : undefined
        }
      />

      <ConsumeFridgeItemModal
        open={Boolean(consumingItem)}
        item={consumingItem}
        loading={Boolean(fridgeStore.consumeLoading)}
        onClose={() => setConsumingItem(null)}
        onConfirm={handleConfirmConsume}
      />
      <WasteFridgeItemModal
        item={wasteItem}
        loading={Boolean(fridgeStore.wasteLoading)}
        error={wasteError}
        onClose={() => {
          if (!fridgeStore.wasteLoading) {
            setWastingItem(null);
            setWasteError(null);
          }
        }}
        onConfirm={handleConfirmWaste}
      />
    </div>
    </ConfigProvider>
  );
}
