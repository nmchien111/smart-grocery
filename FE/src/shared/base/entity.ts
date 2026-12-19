import { Attribute } from "@/modules/attribute";
import { Role } from "@/modules/role";
import { GenderEnum } from "@/shared/constants/enum";
import { Address } from "@/shared/interfaces/common";
import { File } from "@/shared/interfaces/file";

export interface Entity {
  id: string;
  createdAt: string;
  updatedAt: string;
  note?: string;
  tempId: string;
  isDefault?: boolean;
  sortOrder?: number;
}

export interface User extends Entity {
  code: string;
  name: string;
  avatar: File[];
  email: string | null;
  phone: string | null;
  gender: GenderEnum | null;
  dob: Date | null;
  address: Address | null;

  positionId: string | null;
  position: Attribute | null;

  isActive: boolean;

  // TODO: Thông tin đăng nhập
  canLogin: boolean;
  username: string;
  password: string;

  roleId: string | null;
  role: Role | null;
}
