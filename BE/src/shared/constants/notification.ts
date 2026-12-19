import { ActionTypeEnum, NotificationTypeEnum } from "./enum";

export type NotificationContentKey =
  `${NotificationTypeEnum}.${ActionTypeEnum}`;

export type NotificationContentMap = Partial<
  Record<NotificationContentKey, string>
>;

export const NotificationTitleMap: Record<
  NotificationTypeEnum,
  Partial<Record<ActionTypeEnum, string>>
> = {
  [NotificationTypeEnum.SYSTEM]: {},
  [NotificationTypeEnum.HOUSEHOLD]: {
    [ActionTypeEnum.CREATE]: "Thành viên mới tham gia",
  },
  [NotificationTypeEnum.EXPIRY_WARNING]: {
    [ActionTypeEnum.DAILY_WARNING]: "Thực phẩm sắp hết hạn",
    [ActionTypeEnum.DELETE]: "Thực phẩm đã quá hạn",
  },
  [NotificationTypeEnum.SHOPPING_LIST]: {
    [ActionTypeEnum.SYNC_FRIDGE]: "Đã đồng bộ tủ lạnh",
  },
  [NotificationTypeEnum.MEAL_PLAN]: {
    [ActionTypeEnum.CREATE]: "Đã tạo kế hoạch bữa ăn",
  },
};

export const notificationContent: NotificationContentMap = {
  [`${NotificationTypeEnum.EXPIRY_WARNING}.${ActionTypeEnum.DAILY_WARNING}`]:
    "{0} sắp hết hạn sau {1} ngày",
  [`${NotificationTypeEnum.EXPIRY_WARNING}.${ActionTypeEnum.DELETE}`]:
    "{0} đã quá hạn {1} ngày",
  [`${NotificationTypeEnum.SHOPPING_LIST}.${ActionTypeEnum.SYNC_FRIDGE}`]:
    "Danh sách {0} đã đồng bộ {1} lô vào tủ lạnh",
  [`${NotificationTypeEnum.MEAL_PLAN}.${ActionTypeEnum.CREATE}`]:
    "Kế hoạch bữa ăn {0} đã sẵn sàng",
  [`${NotificationTypeEnum.HOUSEHOLD}.${ActionTypeEnum.CREATE}`]:
    "{0} vừa tham gia hộ gia đình",
};
