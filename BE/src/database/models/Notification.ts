import { Entity, Column, OneToMany } from "typeorm";
import { BaseEntity } from "@/shared/base/BaseEntity";
import { ActionTypeEnum, NotificationTypeEnum } from "@/shared/constants/enum";
import { UserNotification } from "./UserNotification";

// Notification entity for system, club, friend, and tournament notifications
@Entity("notifications")
export class Notification extends BaseEntity {
  @Column({ type: "varchar", length: 255 })
  title!: string;

  @Column({ type: "text" })
  content!: string;

  // Trong Notification entity
  @Column({ type: "uuid", nullable: true, default: null })
  oId: string | null;

  @Column({ type: "enum", enum: NotificationTypeEnum })
  type!: NotificationTypeEnum;

  @Column({ type: "enum", enum: ActionTypeEnum, nullable: true, default: null })
  action!: ActionTypeEnum | null;

  @Column({ type: "jsonb", nullable: true })
  metadata?: any;

  @OneToMany(
    () => UserNotification,
    (notification) => notification.notification,
  )
  userNotifications?: UserNotification[];
}
