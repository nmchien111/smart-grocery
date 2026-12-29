import { Entity } from "@/shared/base/entity";
import { GenderEnum } from "@/shared/constants/enum";
import { ApiRequestQuery } from "@/shared/interfaces/api";
import { Address } from "@/shared/interfaces/common";
import { Role } from "../role";
import { File } from "@/shared/interfaces/file";

export interface UserQuery extends ApiRequestQuery {
  moreQuery?: any;
}

export type UserStatusType = "active" | "inactive" | "suspended";

export interface User extends Entity {
  code: string;
  name: string;
  avatar: File[];
  email: string | null;
  phone: string | null;
  gender: GenderEnum | null;
  dob: Date | null;
  address: Address | null;

  isActive: boolean;

  // TODO: Thông tin đăng nhập
  canLogin: boolean;
  username: string;
  password: string;

  roleId: string | null;
  role: Role | null;

  household?: { id: string; name: string } | null;
}

export interface UserSnapshot {
  id: string;
  name: string;
  code: string;
  email: string | null;
  phone: string;
  avatar: File[];
}
