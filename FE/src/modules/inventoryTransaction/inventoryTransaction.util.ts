import dayjs from "dayjs";
import utc from "dayjs/plugin/utc";
import timezone from "dayjs/plugin/timezone";
import {
  InventoryTransactionRefTypeEnum,
  InventoryTransactionTypeEnum,
  InventoryWasteReasonEnum,
} from "@/shared/constants/enum";
import type { InventoryTransaction } from "./inventoryTransaction.model";

dayjs.extend(utc);
dayjs.extend(timezone);

export const referenceLabels: Record<InventoryTransactionRefTypeEnum, string> = {
  [InventoryTransactionRefTypeEnum.SHOPPING_LIST]: "Danh sách mua sắm",
  [InventoryTransactionRefTypeEnum.ADJUSTMENT]: "Điều chỉnh",
  [InventoryTransactionRefTypeEnum.COOK]: "Dùng thực phẩm",
  [InventoryTransactionRefTypeEnum.WASTE]: "Lãng phí",
};

export const wasteReasonLabels: Record<InventoryWasteReasonEnum, string> = {
  [InventoryWasteReasonEnum.EXPIRED]: "Hết hạn",
  [InventoryWasteReasonEnum.SPOILED]: "Hư hỏng",
  [InventoryWasteReasonEnum.SPILLED]: "Rơi / đổ",
  [InventoryWasteReasonEnum.OTHER]: "Khác",
};

export function formatDecimal(value: string): string {
  const match = /^(-?)(\d+)(?:\.(\d+))?$/.exec(value);
  if (!match) return value;
  const fraction = match[3]?.replace(/0+$/, "");
  const integer = match[2].replace(/\B(?=(\d{3})+(?!\d))/g, ".");
  const sign = /^-?0+(?:\.0+)?$/.test(value) ? "" : match[1];
  return `${sign}${integer}${fraction ? `,${fraction}` : ""}`;
}

export function formatDelta(value: string): string {
  const formatted = formatDecimal(value);
  return !value.startsWith("-") && !/^0+(?:\.0+)?$/.test(value) ? `+${formatted}` : formatted;
}

export function formatTransactionDate(value: string): string {
  const date = value ? dayjs(value) : null;
  return date?.isValid()
    ? date.tz("Asia/Ho_Chi_Minh").format("DD/MM/YYYY HH:mm")
    : "Thời gian không xác định";
}

export function getTransactionColor(type: InventoryTransactionTypeEnum): string {
  if (type === InventoryTransactionTypeEnum.PURCHASE_IN) return "green";
  if (type === InventoryTransactionTypeEnum.WASTE) return "red";
  return "blue";
}

export function getIngredientName(item: InventoryTransaction): string {
  return item.ingredient?.name || `Nguyên liệu ${item.ingredientId}`;
}

export function getUnitName(item: InventoryTransaction): string {
  return item.unit?.name || `đơn vị ${item.unitId}`;
}

export function getActorName(item: InventoryTransaction): string {
  return item.actor?.name || (item.actorId ? `Người dùng ${item.actorId}` : "Không xác định");
}
