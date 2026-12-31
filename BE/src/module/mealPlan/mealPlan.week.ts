import { BadRequestError } from "@/shared/types/errors";

export function weekEnd(weekStart: string): string {
  const date = new Date(`${weekStart}T00:00:00.000Z`);
  date.setUTCDate(date.getUTCDate() + 6);
  return date.toISOString().slice(0, 10);
}

export function assertInWeek(date: string, startDate: string, endDate: string): void {
  if (date < startDate || date > endDate) {
    throw new BadRequestError("Ngày của món phải thuộc tuần thực đơn");
  }
}
