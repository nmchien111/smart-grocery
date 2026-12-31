import { Button, DatePicker } from "antd";
import { CalendarOutlined, LeftOutlined, RightOutlined } from "@ant-design/icons";
import dayjs from "dayjs";
import { getWeekStart } from "../mealPlan.util";

export type MealPlanViewMode = "day" | "week";

interface WeekNavigatorProps {
  weekStart: string;
  selectedDate: string;
  viewMode: MealPlanViewMode;
  onChangeViewMode: (mode: MealPlanViewMode) => void;
  onChangeWeek: (nextWeekStart: string) => void;
  summary?: string;
  children?: React.ReactNode;
}

function formatMonthHeading(selectedDate: string): string {
  const month = dayjs(selectedDate, "YYYY-MM-DD").month() + 1;
  return `Tháng ${month}`;
}

export function WeekNavigator({
  weekStart,
  selectedDate,
  viewMode,
  onChangeViewMode,
  onChangeWeek,
  summary,
  children,
}: WeekNavigatorProps) {
  const shiftWeek = (days: number) => {
    onChangeWeek(dayjs(weekStart, "YYYY-MM-DD").add(days, "day").format("YYYY-MM-DD"));
  };

  return (
    <section className="rounded-3xl bg-gradient-to-br from-emerald-800 to-emerald-600 p-4 text-white shadow-md">
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <div className="text-xs text-emerald-100">{formatMonthHeading(selectedDate)}</div>
          <h2 className="m-0 text-xl font-bold text-white">
            {dayjs(weekStart, "YYYY-MM-DD").format("DD/MM")} –{" "}
            {dayjs(weekStart, "YYYY-MM-DD").add(6, "day").format("DD/MM")}
          </h2>
        </div>

        <div className="flex shrink-0 items-center gap-1">
          <Button
            type="text"
            shape="circle"
            aria-label="Tuần trước"
            icon={<LeftOutlined />}
            onClick={() => shiftWeek(-7)}
            className="!bg-white/15 !text-white hover:!bg-white/25"
          />
          <DatePicker
            aria-label="Chọn ngày để nhảy tới tuần"
            format="DD/MM/YYYY"
            allowClear={false}
            inputReadOnly
            value={dayjs(selectedDate, "YYYY-MM-DD")}
            onChange={(d) => {
              if (d) onChangeWeek(getWeekStart(d.format("YYYY-MM-DD")));
            }}
            className="h-8 w-8 justify-center overflow-hidden !rounded-full !border-0 !bg-white/15 !px-0 [&_.ant-picker-input]:!justify-center [&_.ant-picker-input>input]:!hidden [&_.ant-picker-suffix]:!m-0"
            suffixIcon={<CalendarOutlined className="text-white" />}
          />
          <Button
            type="text"
            shape="circle"
            aria-label="Tuần sau"
            icon={<RightOutlined />}
            onClick={() => shiftWeek(7)}
            className="!bg-white/15 !text-white hover:!bg-white/25"
          />
        </div>
      </div>

      <div className="mt-3 flex items-center justify-between gap-2">
        <span className="min-w-0 truncate text-sm text-emerald-50">{summary}</span>
        <div
          className="inline-flex shrink-0 rounded-full bg-black/20 p-0.5"
          role="group"
          aria-label="Chế độ xem thực đơn"
        >
          {(
            [
              { key: "day", label: "Ngày" },
              { key: "week", label: "Tuần" },
            ] as const
          ).map((tab) => {
            const active = viewMode === tab.key;
            return (
              <button
                key={tab.key}
                type="button"
                aria-pressed={active}
                onClick={() => onChangeViewMode(tab.key)}
                className={`cursor-pointer rounded-full border-0 px-3 py-1 text-xs font-semibold transition ${
                  active ? "bg-white text-emerald-800" : "bg-transparent text-white hover:bg-white/15"
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>
      </div>

      {children && <div className="mt-4 flex flex-wrap gap-2">{children}</div>}
    </section>
  );
}
