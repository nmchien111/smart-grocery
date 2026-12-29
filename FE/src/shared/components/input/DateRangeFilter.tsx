import { DatePicker } from "antd";
import dayjs from "dayjs";
import { quickDateRange } from "@/shared/utils/date.util";

export type DateRange = [string, string] | null;

interface DateRangeFilterProps {
  value: DateRange;
  mode: "shopping" | "history";
  onChange: (range: DateRange) => void;
}

export function DateRangeFilter({ value, mode, onChange }: DateRangeFilterProps) {
  const presets: { key: Parameters<typeof quickDateRange>[0]; label: string }[] = [
    { key: "today", label: "Hôm nay" },
    mode === "shopping"
      ? { key: "tomorrow", label: "Ngày mai" }
      : { key: "yesterday", label: "Hôm qua" },
    { key: "week", label: "Tuần này" },
  ];

  return (
    <div className="flex flex-wrap items-center gap-2">
      <DatePicker.RangePicker
        aria-label="Khoảng ngày"
        className="w-full max-w-[280px] rounded-xl sm:w-auto"
        format="DD/MM"
        inputReadOnly
        value={value ? [dayjs(value[0]), dayjs(value[1])] : null}
        disabledDate={(date) => date.year() < 1000 || date.year() > 9998}
        onChange={(dates) =>
          onChange(
            dates?.[0] && dates[1]
              ? [dates[0].format("YYYY-MM-DD"), dates[1].format("YYYY-MM-DD")]
              : null,
          )
        }
      />
      <div
        role="group"
        className="flex flex-wrap gap-1 rounded-2xl bg-slate-200 p-1 dark:bg-slate-800"
        aria-label="Lọc nhanh theo ngày"
      >
        {presets.map(({ key, label }) => {
          const range = quickDateRange(key);
          const selected = value?.[0] === range[0] && value[1] === range[1];
          return (
            <button
              key={key}
              type="button"
              aria-pressed={selected}
              onClick={() => onChange(range)}
              className={`rounded-xl px-4 py-1.5 text-sm font-medium focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary ${
                selected
                  ? "bg-primary text-white"
                  : "text-slate-700 hover:bg-slate-300 dark:text-slate-200 dark:hover:bg-slate-700"
              }`}
            >
              {label}
            </button>
          );
        })}
      </div>
    </div>
  );
}
