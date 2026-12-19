import { User } from "@/database/models/User";
import { BaseSelect } from "@/shared/base/BaseSelect";
import { FindOptionsRelations, FindOptionsSelect } from "typeorm";

export const AuthSelectLite: FindOptionsSelect<User> = {
  ...BaseSelect,
  username: true,
  name: true,
  email: true,
  phone: true,
  dob: true,
  gender: true,
  isActive: true,
  canLogin: true,
  address: true,
};

export const AuthSelectBasic: FindOptionsSelect<User> = {
  ...AuthSelectLite,
};

export const AuthSelectFull: FindOptionsSelect<User> = {
  ...AuthSelectBasic,
  password: true,
};

export const AuthRelations: FindOptionsRelations<User> = {};
