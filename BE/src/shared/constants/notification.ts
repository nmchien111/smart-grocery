import { ActionTypeEnum, NotificationTypeEnum } from "./enum";

type NotificationContentKey = `${NotificationTypeEnum}.${ActionTypeEnum}`;

type NotificationContent = {
  [key in NotificationContentKey]?: string;
};

export const NotificationTitleMap: Record<NotificationTypeEnum, Partial<Record<ActionTypeEnum, string>>> = {
  [NotificationTypeEnum.SYSTEM]: {},
  [NotificationTypeEnum.USER]: {},
  [NotificationTypeEnum.ORDER]: {},
  [NotificationTypeEnum.ORDER_LINE]: {
    [ActionTypeEnum.DAILY_WARNING]: "Đến ngày chạy máy",
  },
  [NotificationTypeEnum.PRODUCTION]: {
    [ActionTypeEnum.DAILY_WARNING]: "Đến hạn hoàn thành",
    [ActionTypeEnum.FAILED]: "Quá hạn hoàn thành",
  },
};

export const notificationContent: NotificationContent = {
  [`${NotificationTypeEnum.PRODUCTION}.${ActionTypeEnum.DAILY_WARNING}`]: "Lệnh sản xuất ${} sắp đến hạn (${}) ngày",
  [`${NotificationTypeEnum.PRODUCTION}.${ActionTypeEnum.FAILED}`]: "Lệnh sản xuất ${} đã quá hạn hoàn thành (${}) ngày",
  [`${NotificationTypeEnum.ORDER_LINE}.${ActionTypeEnum.DAILY_WARNING}`]:
    "SKU (${}) của đơn hàng ${} đã đến ngày chạy máy",
  [`${NotificationTypeEnum.ORDER}.${ActionTypeEnum.DAILY_WARNING}`]: "Đơn hàng ${} sắp đến hạn giao (${} ngày)",
  [`${NotificationTypeEnum.ORDER}.${ActionTypeEnum.FAILED}`]: "Đơn hàng ${} đã quá hạn giao (${} ngày)",
};
