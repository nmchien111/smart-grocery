import { NotificationActionTypeEnum, NotificationTypeEnum } from "../constants/enum";
import { ApiRequestQuery, ApiResponse } from "./api";

export interface NotificationQuery extends ApiRequestQuery {
  productId?: number;
}

export type MetaData = {
  highlightValues?: string[];
  featureId?: number;
  projectId?: number;
  [key: string]: any;
};

export interface Notification {
  id: string;
  oId: string;
  title: string;
  content: string;
  type: NotificationTypeEnum;
  action?: NotificationActionTypeEnum | null;
  isRead: boolean;
  metadata: MetaData;
  createdAt: string;
  updatedAt: string;
}

export interface CreateCollectorNotificationPayload {
  title: string;
  content: string;
  collectorIds: string[];
}

export interface NotificationResponse extends ApiResponse {}
