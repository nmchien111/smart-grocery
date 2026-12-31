import React from "react";
import { Icon } from "@iconify/react";
import { getExpiringLots } from "@/modules/fridgeItem/components/Card";
import { getFoodIcon } from "@/modules/fridgeItem/components/foodIcon";
import { formatQuantity } from "@/shared/utils/number.util";

interface ExpiringGridProps {
  lots: ReturnType<typeof getExpiringLots>;
  onOpen: () => void;
}

export const ExpiringGrid: React.FC<ExpiringGridProps> = ({ lots, onOpen }) => (
  <div className="grid grid-cols-2 gap-2">
    {lots.map(({ item, meta }) => {
      const days = meta.days!;
      const urgent = days <= 0;
      const name = item.ingredient?.name || "Thực phẩm";
      return (
        <button
          key={item.id}
          type="button"
          onClick={onOpen}
          className={`relative min-w-0 overflow-hidden rounded-2xl border-0 p-3 text-left cursor-pointer ${
            urgent
              ? "bg-rose-50 text-rose-600 dark:bg-rose-950/40 dark:text-rose-300"
              : "bg-amber-50 text-amber-600 dark:bg-amber-950/40 dark:text-amber-300"
          }`}
        >
          <Icon icon={getFoodIcon(name)} width={64} className="absolute -right-2 -top-2 opacity-15" />
          {days > 0 ? (
            <span className="flex items-baseline gap-1">
              <span className="text-3xl font-bold leading-none">{days}</span>
              <span className="text-xs font-semibold">ngày nữa</span>
            </span>
          ) : (
            <span className="block text-lg font-bold leading-[30px]">{meta.text}</span>
          )}
          <span className="mt-2 block truncate text-sm font-semibold text-slate-900 dark:text-slate-100">{name}</span>
          <span className="block truncate text-xs text-slate-500 dark:text-slate-400">
            {formatQuantity(Number(item.quantity))} {item.unit?.name || ""}
          </span>
        </button>
      );
    })}
  </div>
);
