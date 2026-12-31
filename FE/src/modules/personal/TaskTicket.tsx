import React from "react";
import dayjs from "dayjs";
import { Icon } from "@iconify/react";

interface TaskTicketProps {
  title: string;
  date?: string | null;
  onClick: () => void;
}

export const TaskTicket: React.FC<TaskTicketProps> = ({ title, date, onClick }) => {
  const day = date ? dayjs(date) : null;
  const diff = day ? day.startOf("day").diff(dayjs().startOf("day"), "day") : null;
  const overdue = diff !== null && diff < 0;
  const status =
    diff === null ? "Chưa đặt ngày" : overdue ? "Quá hạn" : diff === 0 ? "Hôm nay" : `Còn ${diff} ngày`;

  return (
    <button
      type="button"
      onClick={onClick}
      className="flex w-full items-stretch overflow-hidden rounded-2xl border border-solid border-slate-200 bg-white p-0 text-left cursor-pointer dark:border-slate-800 dark:bg-slate-900"
    >
      <span
        className={`flex w-16 shrink-0 flex-col items-center justify-center py-2 text-white ${
          overdue ? "bg-rose-600" : "bg-emerald-600"
        }`}
      >
        {day ? (
          <>
            <span className="text-xl font-bold leading-none">{day.format("DD")}</span>
            <span className="mt-1 text-[11px]">Th{day.format("M")}</span>
          </>
        ) : (
          <Icon icon="solar:cart-large-2-linear" width={24} />
        )}
      </span>
      <span className="min-w-0 flex-1 border-0 border-l-2 border-dashed border-slate-200 px-3 py-3 dark:border-slate-700">
        <span className="block truncate text-sm font-semibold text-slate-900 dark:text-slate-100">{title}</span>
        <span
          className={`block text-xs ${
            overdue ? "text-rose-600 dark:text-rose-400" : "text-slate-500 dark:text-slate-400"
          }`}
        >
          {status}
        </span>
      </span>
      <span className="flex items-center pr-3 text-slate-400">
        <Icon icon="solar:alt-arrow-right-linear" width={18} />
      </span>
    </button>
  );
};
