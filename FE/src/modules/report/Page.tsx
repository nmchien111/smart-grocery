import { useState, type ReactNode } from "react";
import axios from "axios";
import { Alert, Button, ConfigProvider, DatePicker, Skeleton } from "antd";
import { Icon } from "@iconify/react";
import type { UseQueryResult } from "@tanstack/react-query";
import dayjs from "dayjs";
import { useHouseholdStore } from "@/modules/household";
import { HouseholdStatusEnum } from "@/modules/household/household.model";
import { useGlobalData } from "@/shared/hooks/useGlobalData";
import { checkPermission } from "@/shared/utils/permission.util";
import type { DateRange } from "@/shared/components/input/DateRangeFilter";
import { ReportOverview } from "./components/ReportOverview";
import { ReportInventory } from "./components/ReportInventory";
import { ReportSpending } from "./components/ReportSpending";
import { useReportInventory, useReportOverview, useReportSpending } from "./report.store";
import { reportMonthRange, reportWeekRange } from "./reportSummary.util";

type ReportTab = "overview" | "inventory" | "spending";
type PeriodPreset = "thisWeek" | "thisMonth" | "lastMonth" | "custom";

const PERIOD_PRESETS: { value: PeriodPreset; label: string }[] = [
  { value: "thisWeek", label: "Tuần này" },
  { value: "thisMonth", label: "Tháng này" },
  { value: "lastMonth", label: "Tháng trước" },
];

const REPORT_TABS: { value: ReportTab; label: string; icon: string }[] = [
  { value: "overview", label: "Tổng quan", icon: "solar:chart-square-linear" },
  { value: "inventory", label: "Tồn kho", icon: "solar:box-linear" },
  { value: "spending", label: "Giá trị", icon: "solar:wallet-money-linear" },
];

function reportContent<T>(
  query: UseQueryResult<T, Error>,
  render: (data: T) => ReactNode,
): ReactNode {
  const status = axios.isAxiosError(query.error) ? query.error.response?.status : undefined;
  const permissionError =
    axios.isAxiosError(query.error) &&
    status === 401 &&
    query.error.response?.data?.message === "Insufficient permissions";

  if (query.isFetching) return <Skeleton active paragraph={{ rows: 6 }} />;
  if (query.isError) {
    return (
      <Alert
        type="error"
        showIcon
        className="rounded-xl"
        message={permissionError ? "Bạn không có quyền xem báo cáo." : "Không thể tải báo cáo"}
        description={
          status === 403
            ? "Không thể truy cập dữ liệu gia đình hiện tại."
            : query.error instanceof Error && !axios.isAxiosError(query.error)
              ? query.error.message
              : undefined
        }
        action={
          <Button size="small" onClick={() => void query.refetch()}>
            Thử lại
          </Button>
        }
      />
    );
  }
  return query.data ? (
    render(query.data)
  ) : (
    <Alert type="info" showIcon className="rounded-xl" message="Chưa thể tải báo cáo." />
  );
}

export function ReportPage() {
  const { info, permissions } = useGlobalData();
  const canRead = checkPermission(permissions, "report", "read");
  const { ownHousehold, loading: householdLoading, ownError, refetch } = useHouseholdStore();
  const householdId =
    ownHousehold?.status === HouseholdStatusEnum.ACTIVE ? ownHousehold.id : undefined;

  const [preset, setPreset] = useState<PeriodPreset>("thisWeek");
  const [range, setRange] = useState<DateRange>(() => reportWeekRange());
  const [activeTab, setActiveTab] = useState<ReportTab>("overview");

  const overview = useReportOverview(
    info?.id,
    householdId,
    canRead && activeTab === "overview",
    range,
  );
  const inventory = useReportInventory(
    info?.id,
    householdId,
    canRead && activeTab === "inventory",
    range,
  );
  const spending = useReportSpending(
    info?.id,
    householdId,
    canRead && activeTab === "spending",
    range,
  );
  const activeQuery =
    activeTab === "overview" ? overview : activeTab === "inventory" ? inventory : spending;

  const handlePresetChange = (value: PeriodPreset) => {
    setPreset(value);
    if (value === "thisWeek") setRange(reportWeekRange());
    else if (value === "thisMonth") setRange(reportMonthRange(0));
    else if (value === "lastMonth") setRange(reportMonthRange(-1));
  };

  return (
    <ConfigProvider theme={{ token: { colorPrimary: "#047857", borderRadiusLG: 16 } }}>
    <div className="min-h-full w-full space-y-3 bg-slate-50 px-3 pb-24 pt-3 dark:bg-slate-950 md:px-6 md:pt-5">
      {/* Guards */}
      {!info?.id ? (
        <Skeleton active paragraph={{ rows: 3 }} />
      ) : !canRead ? (
        <Alert
          type="warning"
          showIcon
          className="rounded-2xl"
          message="Bạn không có quyền xem báo cáo."
        />
      ) : householdLoading ? (
        <Skeleton active paragraph={{ rows: 3 }} />
      ) : ownError ? (
        <Alert
          type="error"
          showIcon
          className="rounded-2xl"
          message="Không thể tải thông tin gia đình"
          action={
            <Button size="small" onClick={() => void refetch()}>
              Thử lại
            </Button>
          }
        />
      ) : !householdId ? (
        <Alert
          type="info"
          showIcon
          className="rounded-2xl"
          message="Bạn cần tham gia gia đình đang hoạt động để xem báo cáo."
        />
      ) : (
        <>
          <section className="rounded-3xl bg-gradient-to-br from-emerald-800 to-emerald-600 p-4 text-white shadow-md">
            <div className="text-xs text-emerald-100">Báo cáo gia đình</div>
            <h2 className="m-0 truncate text-xl font-bold text-white">{ownHousehold?.name}</h2>
            <div
              className="mt-3 flex max-w-md rounded-full bg-black/20 p-0.5"
              role="group"
              aria-label="Kỳ báo cáo"
            >
              {PERIOD_PRESETS.map((option) => (
                <button
                  key={option.value}
                  type="button"
                  aria-pressed={preset === option.value}
                  onClick={() => handlePresetChange(option.value)}
                  className={`flex-1 cursor-pointer rounded-full border-0 px-2 py-1.5 text-xs font-semibold transition ${
                    preset === option.value
                      ? "bg-white text-emerald-800"
                      : "bg-transparent text-white hover:bg-white/15"
                  }`}
                >
                  {option.label}
                </button>
              ))}
            </div>
            <DatePicker.RangePicker
              aria-label="Khoảng ngày báo cáo"
              className="mt-2 w-full max-w-md !rounded-full !border-0"
              format="DD/MM/YYYY"
              inputReadOnly
              placeholder={["Từ ngày", "Đến ngày"]}
              value={range ? [dayjs(range[0]), dayjs(range[1])] : null}
              disabledDate={(date) => date.year() < 1000 || date.year() > 9998}
              onChange={(dates) => {
                if (dates?.[0] && dates[1]) {
                  setPreset("custom");
                  setRange([dates[0].format("YYYY-MM-DD"), dates[1].format("YYYY-MM-DD")]);
                } else {
                  setPreset("thisWeek");
                  setRange(reportWeekRange());
                }
              }}
            />
          </section>

          <div className="grid grid-cols-3 gap-2" role="tablist" aria-label="Loại báo cáo">
            {REPORT_TABS.map((tab) => {
              const active = activeTab === tab.value;
              return (
                <button
                  key={tab.value}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setActiveTab(tab.value)}
                  className={`flex cursor-pointer items-center justify-center gap-1.5 rounded-2xl border border-solid px-2 py-2.5 text-sm font-semibold transition ${
                    active
                      ? "border-emerald-700 bg-emerald-700 text-white"
                      : "border-slate-200 bg-white text-slate-700 hover:border-emerald-300 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-200"
                  }`}
                >
                  <Icon icon={tab.icon} width={18} />
                  {tab.label}
                </button>
              );
            })}
          </div>

          {activeTab === "overview" &&
            reportContent(overview, (data) => <ReportOverview data={data} />)}
          {activeTab === "inventory" &&
            reportContent(inventory, (data) => <ReportInventory data={data} />)}
          {activeTab === "spending" &&
            reportContent(spending, (data) => <ReportSpending data={data} />)}
        </>
      )}
    </div>
    </ConfigProvider>
  );
}
