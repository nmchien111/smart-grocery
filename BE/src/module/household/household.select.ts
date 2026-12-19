import { Household } from "@/database/models/Household";
import { HouseholdMember } from "@/database/models/HouseholdMember";
import { BaseSelect } from "@/shared/base/BaseSelect";
import { FindOptionsRelations, FindOptionsSelect } from "typeorm";

export const HouseholdMemberSelectBasic: FindOptionsSelect<HouseholdMember> = {
  id: true,
  householdId: true,
  userId: true,
  role: true,
  joinedAt: true,
};

export const HouseholdSelectBasic: FindOptionsSelect<Household> = {
  ...BaseSelect,
  code: true,
  name: true,
  inviteCode: true,
  inviteExpiresAt: true,
  isActive: true,
  status: true,
  createdById: true,
};

export const HouseholdSelectFull: FindOptionsSelect<Household> = {
  ...HouseholdSelectBasic,
  createdBy: {
    id: true,
    name: true,
    email: true,
  },
  members: {
    ...HouseholdMemberSelectBasic,
    user: {
      id: true,
      name: true,
      email: true,
    },
  },
};

export const HouseholdRelations: FindOptionsRelations<Household> = {
  createdBy: true,
  members: {
    user: true,
  },
};
