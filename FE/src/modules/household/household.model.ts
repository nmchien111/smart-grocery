import { Entity } from "@/shared/base/entity";
import { ApiRequestQuery } from "@/shared/interfaces/api";
import { User, UserSnapshot } from "../user";

export enum HouseholdMemberRoleEnum {
  OWNER = "OWNER",
  MEMBER = "MEMBER",
}

export enum HouseholdStatusEnum {
  ACTIVE = "ACTIVE",
  ARCHIVED = "ARCHIVED",
}

export interface Household extends Entity {
  code: string | null;
  name: string;
  inviteCode: string | null;
  inviteExpiresAt: string | Date | null;
  isActive: boolean;
  status: HouseholdStatusEnum;

  createdById: string | null;
  createdBy?: User | UserSnapshot | null;

  /** Bắt buộc từ BE: không suy ra OWNER từ createdById */
  currentMemberRole?: HouseholdMemberRoleEnum | null;
  memberCount?: number;
}

export interface CreateHouseholdRequest {
  name: string;
  code?: string | null;
  note?: string | null;
}

export interface UpdateHouseholdRequest {
  name?: string;
  code?: string | null;
  note?: string | null;
}

export interface HouseholdQuery extends ApiRequestQuery {
  moreQuery?: Record<string, unknown>;
}
