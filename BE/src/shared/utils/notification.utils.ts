import { ActionTypeEnum, NotificationTypeEnum } from "../constants/enum";
import { notificationContent, NotificationTitleMap } from "../constants/notification";
import logger from "./logger";

export const getNotificationData = (data: any, type: NotificationTypeEnum, action: ActionTypeEnum) => {
  try {
    const highlightValueMap: any = {
      [NotificationTypeEnum.ORDER_LINE]: {
        [ActionTypeEnum.DAILY_WARNING]: [data?.sku, data?.code],
      },
      [NotificationTypeEnum.PRODUCTION]: {
        [ActionTypeEnum.DAILY_WARNING]: [data?.code, Math.abs(data?.remainingDays)],
        [ActionTypeEnum.FAILED]: [data?.code, Math.abs(data?.remainingDays)],
      },
      [NotificationTypeEnum.ORDER]: {
        [ActionTypeEnum.DAILY_WARNING]: [data?.poCode, Math.abs(data?.remainingDays)],
        [ActionTypeEnum.FAILED]: [data?.poCode, Math.abs(data?.remainingDays)],
      },
    };

    let content = getNotificationContent(type, action) + (data?.plannedEndDate ? " Hạn hoàn thành: ${}" : "");

    return {
      title: NotificationTitleMap[type][action],
      content,
      metadata: {
        highlightValues: highlightValueMap[type]?.[action] || highlightValueMap[type] || [],
      },
      oId: data?.id || null,
      type,
      action,
    };
  } catch (error) {
    logger.error("Error generating notification data:", error);
    throw error;
  }
};

const getNotificationContent = (type: NotificationTypeEnum, action: ActionTypeEnum): string => {
  return notificationContent[`${type}.${action}`] || "";
};
