interface DayItem {
  date: string;
  label: string;
  dayOfMonth: string;
  isToday: boolean;
}

interface DaySelectorBarProps {
  days: DayItem[];
  selectedDate: string;
  onSelectDate: (date: string) => void;
}

export function DaySelectorBar({ days, selectedDate, onSelectDate }: DaySelectorBarProps) {
  return (
    <div
      className="flex gap-1.5 overflow-x-auto pb-1 lg:grid lg:grid-cols-7 lg:overflow-visible"
      role="tablist"
      aria-label="Chọn ngày trong tuần"
    >
      {days.map((day) => {
        const active = day.date === selectedDate;
        return (
          <button
            key={day.date}
            type="button"
            role="tab"
            aria-selected={active}
            onClick={() => onSelectDate(day.date)}
            className={`flex min-w-[46px] flex-1 cursor-pointer flex-col items-center rounded-2xl border border-solid px-1.5 py-2 transition ${
              active
                ? "border-emerald-700 bg-emerald-700 text-white shadow-xs"
                : "border-slate-200 bg-white text-slate-800 hover:border-emerald-300 hover:bg-emerald-50 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-100 dark:hover:bg-slate-800"
            }`}
          >
            <span
              className={`text-[11px] font-medium ${
                active ? "text-emerald-100" : "text-slate-400 dark:text-slate-500"
              }`}
            >
              {day.label}
            </span>
            <span className="mt-0.5 text-base font-bold leading-tight">{day.dayOfMonth}</span>
            <span
              className={`mt-1 h-1.5 w-1.5 rounded-full ${
                day.isToday ? (active ? "bg-white" : "bg-emerald-600") : "bg-transparent"
              }`}
            />
          </button>
        );
      })}
    </div>
  );
}
