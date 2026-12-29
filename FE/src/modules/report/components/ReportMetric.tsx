import type { ReactNode } from "react";

export type MetricTone = "blue" | "green" | "orange" | "purple" | "red" | "slate";

const toneStyles: Record<MetricTone, { card: string; icon: string }> = {
  blue: { card: "bg-sky-50 dark:bg-sky-950/40", icon: "bg-sky-600" },
  green: { card: "bg-emerald-50 dark:bg-emerald-950/40", icon: "bg-emerald-600" },
  orange: { card: "bg-amber-50 dark:bg-amber-950/40", icon: "bg-amber-500" },
  purple: { card: "bg-violet-50 dark:bg-violet-950/40", icon: "bg-violet-600" },
  red: { card: "bg-rose-50 dark:bg-rose-950/40", icon: "bg-rose-500" },
  slate: { card: "bg-slate-100 dark:bg-slate-800", icon: "bg-slate-500" },
};

export function ReportMetric({
  label,
  value,
  detail,
  icon,
  tone = "slate",
  badge,
}: {
  label: string;
  value: string | number;
  detail?: string;
  icon?: ReactNode;
  tone?: MetricTone;
  badge?: ReactNode;
}) {
  const style = toneStyles[tone];

  return (
    <div className={`min-w-0 rounded-2xl p-3.5 ${style.card}`}>
      {icon && (
        <div
          className={`flex h-9 w-9 items-center justify-center rounded-full text-base text-white ${style.icon}`}
        >
          {icon}
        </div>
      )}
      <div className="mt-3 flex flex-wrap items-baseline gap-2">
        <div className="break-words text-xl font-bold tracking-tight text-slate-900 dark:text-slate-50 sm:text-2xl">
          {value}
        </div>
        {badge}
      </div>
      <div className="text-sm font-semibold text-slate-900 dark:text-slate-100">{label}</div>
      {detail && <div className="mt-0.5 text-xs text-slate-600 dark:text-slate-300">{detail}</div>}
    </div>
  );
}
