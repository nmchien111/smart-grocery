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
  onboardingRequired: true,
  address: true,
  roleId: true,
};

export const AuthSelectBasic: FindOptionsSelect<User> = {
  ...AuthSelectLite,
};

export const AuthSelectFull: FindOptionsSelect<User> = {
  ...AuthSelectBasic,
  role: {
    id: true,
    name: true,
    type: true,
    permissions: true,
  },
};

export const AuthRelations: FindOptionsRelations<User> = {
  role: true,
};
