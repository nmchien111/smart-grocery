import dayjs, { Dayjs } from "dayjs";
import { FormatData } from "@/shared/interfaces/format";

export const defaultStartDate = dayjs().startOf("month").format("YYYY-MM-DD");
export const defaultEndDate = dayjs().endOf("month").format("YYYY-MM-DD");

export function quickDateRange(
  preset: "today" | "tomorrow" | "yesterday" | "week",
  today = dayjs(),
): [string, string] {
  const date = preset === "week"
    ? today.subtract((today.day() + 6) % 7, "day")
    : today.add(preset === "tomorrow" ? 1 : preset === "yesterday" ? -1 : 0, "day");
  return [date.format("YYYY-MM-DD"), date.add(preset === "week" ? 6 : 0, "day").format("YYYY-MM-DD")];
}

export type DateInput = Dayjs | string | Date | null | undefined | any;

const normalize = (value: DateInput): Dayjs | null => {
  if (!value) return null;

  if (dayjs.isDayjs(value)) {
    if (typeof value?.toDate === "function") return value as Dayjs;

    // structuredClone của Dayjs có thể vẫn mang cờ $isDayjsObject
    // nhưng mất prototype/method.
    const rawValue = value as { $d?: unknown };
    if (rawValue.$d instanceof Date) {
      return dayjs(rawValue.$d);
    }

    return null;
  }

  if (value instanceof Date) return dayjs(value);

  if (typeof value === "string") {
    const parsed = dayjs(value);
    return parsed.isValid() ? parsed : null;
  }

  // structuredClone case
  if (value?.$d instanceof Date) {
    return dayjs(value.$d);
  }

  return null;
};

/**
 * Lấy ngày đầu và cuối của tháng hiện tại dưới dạng chuỗi ISO.
 * @returns Một object chứa `fromDate` (ngày đầu tháng) và `toDate` (ngày cuối tháng).
 */
export const getStartAndEndOfMonth = (): {
  fromDate: string;
  toDate: string;
} => {
  const fromDate = dayjs().startOf("month").toISOString();
  const toDate = dayjs().endOf("month").toISOString();
  return { fromDate, toDate };
};

/**
 * Format ngày giống như DatePicker sử dụng client format config
 * @param date Chuỗi hoặc đối tượng Date
 * @param format Định dạng từ useGlobalData().format
 * @returns Chuỗi ngày đã format hoặc ""
 */
export const formatDate = (
  date: string | Date | undefined | null,
  format?: FormatData | null,
): string => {
  if (!date) return "";

  const d = dayjs(date);
  if (!d.isValid()) return "";

  const showTime = format?.timeDisplayMode === "both" || format?.timeDisplayMode === "form_only";

  const fullFormat = showTime
    ? `${format.dateFormat} ${format.timeFormat}`
    : format?.dateFormat || "DD/MM/YYYY";

  return d.format(fullFormat);
};

export const formatDateDDMMYYYY = (date: string | Date | undefined | null): string => {
  if (!date) return "";

  return dayjs(date).format("DD/MM/YYYY");
};

export const formatDateYYYYMMDD = (value: string | null) => {
  if (!value) return null;
  return dayjs(value).format("YYYY-MM-DD");
};

export function formatDateTimeDDMMYYYY(dateString?: string | null): string {
  if (!dateString) return "";
  return dayjs(dateString).format("DD/MM/YYYY HH:mm");
}

export const getSessionStartDate = (): string => {
  const startDate = sessionStorage.getItem("dateRangeStart");
  return startDate || defaultStartDate;
};
export const getSessionEndDate = (): string => {
  const endDate = sessionStorage.getItem("dateRangeEnd");
  return endDate || defaultEndDate;
};

const dateFields: string[] = [
  "dob",
  "expectedCompletedAt",
  "timeAt",
  "invoiceDate",
  "deliveryDate",
  "purchaseDate",
  "identification.issuedDate",
  "identification.expirationDate",

  "signedAt",
  "expiresAt",

  "transactionDate",

  "requestReceivedDate",
  "analysisDesignDate",
  "contractDate",
  "startDate",
  "plannedStartDate",
  "plannedEndDate",
  "actualEndDate",
  "plannedInstallationDate",
  "actualInstallationDate",
  "plannedAcceptanceDate",
  "actualAcceptanceDate",

  "workingDate",

  "testDate",
  "fixedDate",

  "task.plannedEndDate",
  "start",
  "end",
  "date",
  "receivedAt",
  "occurredAt",
  "deliveryDeadline",
  "machineStartAt",
  "lines.machineStartAt",
];

const dateTimeFields: string[] = ["start", "end", "receivedAt", "occurredAt", "timeAt"];

export function formatDateYYYYMMDDNative(value: any): string | null {
  if (!value) return null;

  return dayjs(value).startOf("day").toISOString();
}

export function formatDatetimeNative(value: DateInput): string | null {
  const d = normalize(value);
  if (!d) return null;

  return d.toDate().toISOString();
}

export function formatDateYYYYMMDDToUTC(value: DateInput): string | null {
  const d = normalize(value);
  if (!d) return null;

  return d.startOf("day").toDate().toISOString();
}

function setDateValue(obj: any, keys: string[]) {
  if (!obj) return;

  const key = keys[0];

  // Nếu là mảng → apply cho từng phần tử
  if (Array.isArray(obj)) {
    obj.forEach((item) => setDateValue(item, keys));
    return;
  }

  // Nếu là key cuối
  if (keys.length === 1) {
    if (!obj[key]) return;

    if (dateTimeFields.includes(key)) {
      obj[key] = formatDatetimeNative(obj[key]);
    } else {
      obj[key] = formatDateYYYYMMDDToUTC(obj[key]);
    }

    return;
  }

  // Đi tiếp xuống
  setDateValue(obj[key], keys.slice(1));
}

// TODO: Gửi về cho Backend
export function formatFormData<T extends Record<string, any>>(data: T): T {
  const formattedData = structuredClone(data);

  for (const path of dateFields) {
    const keys = path.split(".");
    setDateValue(formattedData, keys);
  }

  return formattedData;
}

// TODO: Nhận từ Backend
export function parseFormDataDates<T extends Record<string, any>>(data: T): T {
  try {
    // Deep clone để tránh lỗi "read-only property"
    const parsedData = structuredClone(data);
    console.log({ parsedData });
    for (const path of dateFields) {
      const keys = path.split(".");
      let current: any = parsedData;

      for (let i = 0; i < keys.length - 1; i++) {
        if (!current[keys[i]]) {
          current = null;
          break;
        }
        current = current[keys[i]];
      }

      if (current) {
        const lastKey = keys[keys.length - 1];
        if (current[lastKey]) {
          current[lastKey] = dayjs(current[lastKey]);
        }
      }
    }
    return parsedData;
  } catch (error) {
    console.error("Error parsing form data dates:", error);
    return data; // Trả về dữ liệu gốc nếu có lỗi
  }
}

export const formatTime = (
  date: string | Date | undefined | null,
  format?: FormatData | null,
): string => {
  if (!date) return "";
  const d = dayjs(date);
  if (!d.isValid()) return "";
  return d.format(format?.timeFormat || "HH:mm");
};

export function timeAgo(isoString?: string): string {
  if (!isoString) return "";
  const now = new Date();
  const past = new Date(isoString);
  const diffInSeconds = Math.floor((now.getTime() - past.getTime()) / 1000);

  if (diffInSeconds < 60) {
    return `${diffInSeconds} giây trước`;
  }

  const diffInMinutes = Math.floor(diffInSeconds / 60);
  if (diffInMinutes < 60) {
    return `${diffInMinutes} phút trước`;
  }

  const diffInHours = Math.floor(diffInMinutes / 60);
  if (diffInHours < 24) {
    return `${diffInHours} giờ trước`;
  }

  const diffInDays = Math.floor(diffInHours / 24);
  if (diffInDays < 30) {
    return `${diffInDays} ngày trước`;
  }

  const diffInMonths = Math.floor(diffInDays / 30);
  if (diffInMonths < 12) {
    return `${diffInMonths} tháng trước`;
  }

  const diffInYears = Math.floor(diffInMonths / 12);
  return `${diffInYears} năm trước`;
}

export const formatVietNamDate = (date: string | Date | undefined | null): string => {
  if (!date) return "";

  const d = dayjs(date);
  if (!d.isValid()) return "";

  const day = d.locale("vi");

  return `Ngày ${day.date()} tháng ${day.month() + 1} năm ${day.year()}`;
};

export const calculateDateProgress = (start: DateInput, end: DateInput): number => {
  const startDate = normalize(start);
  const endDate = normalize(end);
  if (!startDate || !endDate) return 0;

  const today = dayjs();

  if (today.isBefore(startDate)) return 0;
  if (today.isAfter(endDate)) return 100;

  const totalDuration = endDate.diff(startDate, "second");
  const elapsed = today.diff(startDate, "second");
  return Math.round((elapsed / totalDuration) * 100);
};
