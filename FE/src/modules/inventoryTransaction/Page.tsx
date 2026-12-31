import { useEffect, useState } from "react";
import { ArrowLeftOutlined } from "@ant-design/icons";
import { Alert, Button, Empty, Pagination, Skeleton, Typography } from "antd";
import dayjs from "dayjs";
import { useNavigate } from "react-router-dom";
import { useHouseholdStore } from "@/modules/household";
import { privateRoutesName } from "@/shared/constants/routerName";
import { useGlobalData } from "@/shared/hooks/useGlobalData";
import { checkPermission } from "@/shared/utils/permission.util";
import { DateRangeFilter, type DateRange } from "@/shared/components/input/DateRangeFilter";
import { quickDateRange } from "@/shared/utils/date.util";
import type { InventoryTransaction } from "./inventoryTransaction.model";
import { useInventoryTransactionStore } from "./inventoryTransaction.store";
import { InventoryTransactionCard } from "./components/Card";
import { InventoryTransactionDetailModal } from "./components/DetailModal";
import { InventoryTransactionTable } from "./components/InventoryTransactionTable";

const PAGE_SIZE = 20;

function getErrorDetails(error: unknown): { statusCode?: number; message?: string } {
  if (!error || typeof error !== "object") return {};
  return {
    statusCode:
      "statusCode" in error && typeof error.statusCode === "number" ? error.statusCode : undefined,
    message: "message" in error && typeof error.message === "string" ? error.message : undefined,
  };
}

export function InventoryTransactionPage() {
  const navigate = useNavigate();
  const { info, permissions, currentHousehold } = useGlobalData();
  const {
    ownHousehold,
    loading: householdLoading,
    ownError,
    refetch: refetchHousehold,
  } = useHouseholdStore();
  const householdId = currentHousehold?.id ?? ownHousehold?.id;
  const canRead = checkPermission(permissions, "inventoryTransaction", "read");
  const [page, setPage] = useState(1);
  const [dateRange, setDateRange] = useState<DateRange>(() => quickDateRange("today"));
  const [selection, setSelection] = useState<{
    id: string;
    userId: string;
    householdId: string;
  } | null>(null);
  const history = useInventoryTransactionStore({
    householdId,
    page,
    size: PAGE_SIZE,
    fromDate: dateRange?.[0],
    toDate: dateRange ? dayjs(dateRange[1]).add(1, "day").format("YYYY-MM-DD") : undefined,
  });

  useEffect(() => {
    setPage(1);
    setSelection(null);
  }, [householdId, info?.id]);

  const totalRecords = history.data?.pagination?.totalRecords ?? 0;
  const items = history.data?.data ?? [];
  const lastPage = Math.max(1, Math.ceil(totalRecords / PAGE_SIZE));
  const isPageOutOfRange =
    history.isSuccess && history.data?.pagination?.currentPage === page && page > lastPage;
  useEffect(() => {
    if (isPageOutOfRange) setPage((current) => Math.min(current, lastPage));
  }, [isPageOutOfRange, lastPage]);

  const selectedItem =
    canRead &&
    history.isSuccess &&
    selection &&
    info?.id &&
    householdId &&
    selection.userId === info.id &&
    selection.householdId === householdId
      ? (items.find((item) => item.id === selection.id) ?? null)
      : null;
  const handleSelect = (item: InventoryTransaction) => {
    if (info?.id && householdId) setSelection({ id: item.id, userId: info.id, householdId });
  };
  const error = getErrorDetails(history.error);
  const isUnavailable = error.statusCode === 503;

  return (
    <div className="min-h-full w-full space-y-3 bg-slate-50 px-3 pb-24 pt-3 dark:bg-slate-950">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <Typography.Title level={4} className="!mb-0">
          Lịch sử tiêu thụ
        </Typography.Title>
        <Button
          icon={<ArrowLeftOutlined />}
          onClick={() => navigate(privateRoutesName.inventories.fridgeItem)}
        >
          Tủ lạnh
        </Button>
      </div>

      {info?.id && canRead && householdId && (
        <div className="flex flex-wrap items-center gap-2">
          <DateRangeFilter
            mode="history"
            value={dateRange}
            onChange={(range) => {
              setDateRange(range);
              setPage(1);
              setSelection(null);
            }}
          />
        </div>
      )}

      {!info?.id ? (
        <Skeleton active paragraph={{ rows: 2 }} />
      ) : !canRead ? (
        <Alert type="warning" showIcon message="Bạn không có quyền xem lịch sử biến động kho." />
      ) : !householdId && householdLoading ? (
        <Skeleton active paragraph={{ rows: 2 }} />
      ) : !householdId && ownError ? (
        <Alert
          type="error"
          showIcon
          message="Không thể tải thông tin gia đình"
          action={
            <Button size="small" onClick={() => void refetchHousehold()}>
              Thử lại
            </Button>
          }
        />
      ) : !householdId ? (
        <Alert type="info" showIcon message="Vui lòng chọn hoặc tạo gia đình để xem lịch sử." />
      ) : history.isLoading || isPageOutOfRange ? (
        <Skeleton active paragraph={{ rows: 4 }} />
      ) : history.isError ? (
        <Alert
          type={isUnavailable ? "info" : "error"}
          showIcon
          message={
            isUnavailable
              ? "Lịch sử tiêu thụ đang được hoàn thiện"
              : "Không thể tải lịch sử tiêu thụ"
          }
          description={error.message}
          action={
            <Button size="small" onClick={() => void history.refetch()}>
              Thử lại
            </Button>
          }
        />
      ) : history.isSuccess ? (
        <>
          {items.length === 0 ? (
            <Empty
              image={Empty.PRESENTED_IMAGE_SIMPLE}
              description={
                dateRange
                  ? "Không có biến động kho trong khoảng ngày đã chọn"
                  : "Chưa có biến động kho"
              }
            />
          ) : (
            <>
              <div className="space-y-2.5 md:hidden">
                {items.map((item) => (
                  <InventoryTransactionCard key={item.id} item={item} onSelect={handleSelect} />
                ))}
              </div>
              <div className="hidden overflow-hidden rounded-2xl bg-white dark:bg-slate-900 md:block">
                <InventoryTransactionTable items={items} onSelect={handleSelect} />
              </div>
              {totalRecords > PAGE_SIZE && (
                <div className="flex justify-center pt-1">
                  <Pagination
                    current={page}
                    pageSize={PAGE_SIZE}
                    total={totalRecords}
                    showSizeChanger={false}
                    onChange={(nextPage) => {
                      setSelection(null);
                      setPage(nextPage);
                    }}
                  />
                </div>
              )}
            </>
          )}
        </>
      ) : (
        <Alert type="info" showIcon message="Chưa thể tải lịch sử biến động kho." />
      )}
      <InventoryTransactionDetailModal item={selectedItem} onClose={() => setSelection(null)} />
    </div>
  );
}
