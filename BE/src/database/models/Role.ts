import { Entity, Column, Index, OneToMany } from "typeorm";
import { BaseEntity } from "@/shared/base/BaseEntity";
import { User } from "./User";

export const PERMISSIONS = ["create", "read", "update", "delete"] as const;

export const MODULES = [
  // Household & members
  "report",
  "household",
  "dietaryProfile",
  "user",
  "role",

  // Master data
  "category",
  "unit",
  "ingredient",

  // Fridge & inventory
  "fridgeItem",
  "inventoryReport",
  "inventoryTransaction",

  // Shopping & meal planning
  "shoppingList",
  "recipe",
  "mealPlan",

  // AI & notifications
  "ai",
  "notification",
] as const;

export enum RoleTypeEnum {
  SYSTEM = "system",
  USER = "user",
}

export enum RoleCodeEnum {
  NO_HOUSEHOLD = "no_household",
  OWNER = "owner",
  MEMBER = "member",
}

export type Permission = (typeof PERMISSIONS)[number];
export type Module = (typeof MODULES)[number];

export type PermissionStructure = {
  [key in Module]?: Permission[];
};

@Entity("roles")
export class Role extends BaseEntity {
  @Column({ type: "varchar", length: 255 })
  name: string;

  @Column({
    type: "enum",
    enum: RoleTypeEnum,
    default: RoleTypeEnum.SYSTEM,
  })
  type: RoleTypeEnum;

  @Index("uq_roles_special_code", { unique: true, where: '"code" IS NOT NULL' })
  @Column({
    type: "enum",
    enum: RoleCodeEnum,
    nullable: true,
  })
  code: RoleCodeEnum | null;

  @Column({ type: "jsonb", default: {} })
  permissions!: PermissionStructure;

  @OneToMany(() => User, (user) => user.role)
  users: User[];

  userCount?: number;
}
