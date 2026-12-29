import dayjs from "dayjs";
import type { MealPlanItem, MealSlotKey } from "./mealPlan.model";

/** Trả về Thứ Hai (YYYY-MM-DD) của tuần chứa `dateStr` */
export function getWeekStart(dateStr?: string): string {
  const d = dateStr ? dayjs(dateStr, "YYYY-MM-DD") : dayjs();
  const day = d.day(); // 0 = CN, 1 = T2, ..., 6 = T7
  const diff = day === 0 ? -6 : 1 - day;
  return d.add(diff, "day").format("YYYY-MM-DD");
}

/** Sinh mảng 7 ngày liên tiếp từ `weekStart` (Thứ Hai -> Chủ Nhật) */
export function getWeekDays(weekStart: string) {
  const start = dayjs(weekStart, "YYYY-MM-DD");
  const dayLabels = ["T2", "T3", "T4", "T5", "T6", "T7", "CN"];
  return dayLabels.map((label, idx) => {
    const current = start.add(idx, "day");
    return {
      date: current.format("YYYY-MM-DD"),
      label,
      dayOfMonth: current.format("DD"),
      displayShort: current.format("DD/MM"),
      isToday: current.format("YYYY-MM-DD") === dayjs().format("YYYY-MM-DD"),
    };
  });
}

export function formatWeekRange(weekStart: string): string {
  const start = dayjs(weekStart, "YYYY-MM-DD");
  const end = start.add(6, "day");
  return `${start.format("DD/MM")} - ${end.format("DD/MM/YYYY")}`;
}

export function groupItemsByDateAndSlot(
  items: MealPlanItem[] = [],
  date: string,
): Record<MealSlotKey, MealPlanItem[]> {
  const grouped: Record<MealSlotKey, MealPlanItem[]> = {
    breakfast: [],
    lunch: [],
    dinner: [],
    snack: [],
  };

  for (const item of items) {
    if (item.date !== date) continue;
    const key = item.mealType as MealSlotKey;
    if (grouped[key]) grouped[key].push(item);
  }

  return grouped;
}
