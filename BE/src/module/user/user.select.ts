import { User } from "@/database/models/User";
import { BaseSelect } from "@/shared/base/BaseSelect";
import { FindOptionsRelations, FindOptionsSelect } from "typeorm";

export const UserSelectBasic: FindOptionsSelect<User> = {
  ...BaseSelect,
  code: true,
  name: true,
  email: true,
  phone: true,
  dob: true,
  gender: true,
  isActive: true,
  canLogin: true,
  address: true,
  weight: true,
  height: true,
  roleId: true,
};

export const UserSelectFull: FindOptionsSelect<User> = {
  ...UserSelectBasic,
  role: true,
};

export const UserRelations: FindOptionsRelations<User> = {
  role: true,
};
