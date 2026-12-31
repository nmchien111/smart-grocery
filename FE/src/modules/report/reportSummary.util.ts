import dayjs, { type Dayjs } from "dayjs";
import utc from "dayjs/plugin/utc";
import timezone from "dayjs/plugin/timezone";
import { quickDateRange } from "../../shared/utils/date.util";

dayjs.extend(utc);
dayjs.extend(timezone);

export function reportWeekRange(now: Dayjs = dayjs()): [string, string] {
  return quickDateRange("week", now.tz("Asia/Ho_Chi_Minh"));
}

export function reportMonthRange(offset: 0 | -1, now: Dayjs = dayjs()): [string, string] {
  const month = now.tz("Asia/Ho_Chi_Minh").add(offset, "month");
  return [month.startOf("month").format("YYYY-MM-DD"), month.endOf("month").format("YYYY-MM-DD")];
}

export function formatReportDecimal(value: string): string {
  const [whole, fraction] = value.split(".");
  const grouped = whole.replace(/\B(?=(\d{3})+(?!\d))/g, ".");
  return fraction && !/^0+$/.test(fraction) ? `${grouped},${fraction}` : grouped;
}
