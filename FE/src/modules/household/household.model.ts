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

export enum HouseholdLeaveRequestStatusEnum {
  PENDING = "PENDING",
  APPROVED = "APPROVED",
  REJECTED = "REJECTED",
}

export type HouseholdLeaveDecision =
  | HouseholdLeaveRequestStatusEnum.APPROVED
  | HouseholdLeaveRequestStatusEnum.REJECTED;

export interface HouseholdLeaveRequest {
  id: string;
  memberId: string;
  status: HouseholdLeaveRequestStatusEnum;
  decidedById: string | null;
  decidedAt: string | null;
  createdAt: string;
}

export interface PendingHouseholdLeaveRequest {
  id: string;
  memberId: string;
  userId: string;
  name: string;
  createdAt: string;
}

export interface InviteCodeResponse {
  inviteCode: string;
  inviteExpiresAt: string;
}

export interface JoinHouseholdResponse {
  id: string;
  name: string;
  currentMemberRole: HouseholdMemberRoleEnum;
}

export interface HouseholdMember {
  id: string;
  name: string;
  role: HouseholdMemberRoleEnum;
  joinedAt: string;
}

export interface Household extends Entity {
  code: string | null;
  name: string;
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
