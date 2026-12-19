import { ActionTypeEnum, NotificationTypeEnum } from "../constants/enum";
import {
  notificationContent,
  NotificationTitleMap,
} from "../constants/notification";
import logger from "./logger";

export interface NotificationPayloadInput {
  id?: string | null;
  name?: string | null;
  title?: string | null;
  remainingDays?: number | null;
  syncedCount?: number | null;
  expiryDate?: string | Date | null;
}

export interface NotificationDataResult {
  title: string;
  content: string;
  rawTemplate: string;
  metadata: {
    highlightValues: Array<string | number>;
    expiryDate?: string | Date | null;
  };
  oId: string | null;
  type: NotificationTypeEnum;
  action: ActionTypeEnum;
}

const formatTemplate = (
  template: string,
  values: Array<string | number>,
): string => {
  return template.replace(/\{(\d+)\}/g, (match, indexStr) => {
    const idx = Number(indexStr);
    return idx < values.length ? String(values[idx]) : match;
  });
};

const getNotificationContent = (
  type: NotificationTypeEnum,
  action: ActionTypeEnum,
): string => {
  return notificationContent[`${type}.${action}`] ?? "";
};

export const getNotificationData = (
  data: NotificationPayloadInput | null | undefined,
  type: NotificationTypeEnum,
  action: ActionTypeEnum,
): NotificationDataResult => {
  try {
    const label = data?.name ?? data?.title ?? "Mục chưa đặt tên";
    const days = Math.abs(Number(data?.remainingDays ?? 0));
    const syncedCount = Number(data?.syncedCount ?? 0);

    const highlightValueMap: Partial<
      Record<
        NotificationTypeEnum,
        Partial<Record<ActionTypeEnum, Array<string | number>>>
      >
    > = {
      [NotificationTypeEnum.EXPIRY_WARNING]: {
        [ActionTypeEnum.DAILY_WARNING]: [label, days],
        [ActionTypeEnum.DELETE]: [label, days],
      },
      [NotificationTypeEnum.SHOPPING_LIST]: {
        [ActionTypeEnum.SYNC_FRIDGE]: [label, syncedCount],
      },
      [NotificationTypeEnum.MEAL_PLAN]: {
        [ActionTypeEnum.CREATE]: [label],
      },
      [NotificationTypeEnum.HOUSEHOLD]: {
        [ActionTypeEnum.CREATE]: [label],
      },
    };

    const rawTemplate = getNotificationContent(type, action);
    const highlightValues = highlightValueMap[type]?.[action] ?? [];
    let content = formatTemplate(rawTemplate, highlightValues);

    if (data?.expiryDate) {
      content = `${content} (HSD: ${String(data.expiryDate)})`.trim();
    }

    const title =
      NotificationTitleMap[type]?.[action] ??
      NotificationTitleMap[NotificationTypeEnum.SYSTEM]?.[action] ??
      "Thông báo hệ thống";

    return {
      title,
      content,
      rawTemplate,
      metadata: {
        highlightValues,
        expiryDate: data?.expiryDate ?? null,
      },
      oId: data?.id ?? null,
      type,
      action,
    };
  } catch (error) {
    logger.error("Error generating notification data:", error);
    throw error;
  }
};
