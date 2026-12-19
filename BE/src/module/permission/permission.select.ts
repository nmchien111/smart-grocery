import { Role } from "@/database/models/Role";
import { BaseSelect } from "@/shared/base/BaseSelect";
import { FindOptionsRelations, FindOptionsSelect } from "typeorm";

export const PermissionSelectBasic: FindOptionsSelect<Role> = {
  ...BaseSelect,
  name: true,
  code: true,
  type: true,
  permissions: true,
};

export const PermissionSelectFull: FindOptionsSelect<Role> = {
  ...PermissionSelectBasic,
};

export const PermissionRelations: FindOptionsRelations<Role> = {};
