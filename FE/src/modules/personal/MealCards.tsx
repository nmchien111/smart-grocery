import React from "react";
import { Icon } from "@iconify/react";
import {
  MEAL_SLOT_OPTIONS,
  type MealPlanItem,
} from "@/modules/mealPlan/mealPlan.model";

const SLOT_STYLES = {
  breakfast: {
    icon: "solar:sunrise-bold-duotone",
    className: "bg-amber-50 text-amber-600 dark:bg-amber-950/40 dark:text-amber-300",
  },
  lunch: {
    icon: "solar:sun-bold-duotone",
    className: "bg-sky-50 text-sky-600 dark:bg-sky-950/40 dark:text-sky-300",
  },
  dinner: {
    icon: "solar:moon-stars-bold-duotone",
    className: "bg-violet-50 text-violet-600 dark:bg-violet-950/40 dark:text-violet-300",
  },
  snack: {
    icon: "solar:cup-hot-bold-duotone",
    className: "bg-rose-50 text-rose-600 dark:bg-rose-950/40 dark:text-rose-300",
  },
};

interface MealCardsProps {
  items: MealPlanItem[];
  canAdd: boolean;
  onOpen: () => void;
}

export const MealCards: React.FC<MealCardsProps> = ({ items, canAdd, onOpen }) => {
  // Bữa phụ chỉ hiện khi đã có món
  const slots = MEAL_SLOT_OPTIONS.map((slot) => ({
    ...slot,
    meals: items.filter((item) => item.mealType === slot.value),
  })).filter((slot) => slot.value !== "snack" || slot.meals.length > 0);

  return (
    <div className="grid auto-cols-fr grid-flow-col gap-2">
      {slots.map((slot) => {
        const style = SLOT_STYLES[slot.value];
        const names = slot.meals.map((item) => item.recipe?.name || "Món ăn").join(", ");
        return (
          <button
            key={slot.value}
            type="button"
            onClick={onOpen}
            className={`flex min-h-[124px] min-w-0 flex-col items-center gap-1.5 rounded-2xl border-0 px-2 py-3 text-center cursor-pointer ${style.className}`}
          >
            <Icon icon={style.icon} width={28} />
            <span className="text-xs font-semibold">{slot.label}</span>
            {names ? (
              <span className="line-clamp-3 text-xs font-semibold text-slate-900 dark:text-slate-100">
                {names}
              </span>
            ) : canAdd ? (
              <Icon icon="solar:add-circle-linear" width={22} className="mt-1 opacity-70" aria-label="Thêm món" />
            ) : (
              <span className="text-xs text-slate-400">Chưa có</span>
            )}
          </button>
        );
      })}
    </div>
  );
};
