import { Entity, Column } from "typeorm";
import { BaseEntity } from "@/shared/base/BaseEntity";

export const PERMISSIONS = ["create", "read", "update", "delete"] as const;

export const MODULES = [
  // TODO: Danh mục
  "user",
  "permission",
  "warehouse",
  "order",
  "sku",
  "material",
  "production",
  "dashboard",
] as const;

export type Permission = (typeof PERMISSIONS)[number];

export type Module = (typeof MODULES)[number];

// Interface để định nghĩa cấu trúc permissions
export type PermissionStructure = {
  [key in Module]?: Permission[];
};

@Entity("roles")
export class Role extends BaseEntity {
  @Column({ type: "varchar", length: 255 })
  name: string;

  @Column({ type: "jsonb", default: {} })
  permissions!: PermissionStructure;
}
