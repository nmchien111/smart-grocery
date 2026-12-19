import { Entity, Column, OneToMany, Index } from "typeorm";
import { BaseEntity } from "@/shared/base/BaseEntity";
import { User } from "./User";

export const PERMISSIONS = ["create", "read", "update", "delete"] as const;

export const MODULES = [
  // Household & members
  "household",
  "dietaryProfile",
  "user",
  "role",

  // Master data
  "category",
  "unit",
  "ingredient",

  // Fridge & inventory
  "fridge",
  "inventoryTransaction",
  "report",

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

export type Permission = (typeof PERMISSIONS)[number];
export type Module = (typeof MODULES)[number];

export type PermissionStructure = {
  [key in Module]?: Permission[];
};

@Entity("roles")
@Index("uq_roles_code_active", ["code"], {
  unique: true,
  where: '"code" IS NOT NULL AND "deletedAt" IS NULL',
})
export class Role extends BaseEntity {
  @Column({ type: "varchar", length: 255 })
  name: string;

  @Column({ type: "varchar", length: 255, nullable: true, default: null })
  code: string | null;

  @Column({
    type: "enum",
    enum: RoleTypeEnum,
    default: RoleTypeEnum.SYSTEM,
  })
  type: RoleTypeEnum;

  @Column({ type: "jsonb", default: {} })
  permissions!: PermissionStructure;

  @OneToMany(() => User, (user) => user.role)
  users: User[];

  userCount?: number;
}
