import { z } from "zod";
import {
  BaseQuerySchema,
  BaseParamsSchema,
  DateTransform,
  BaseCreateSchema,
  BaseUpdateSchema,
} from "@/shared/base/BaseValidator";
import {
  HouseholdMemberRoleEnum,
  HouseholdStatusEnum,
} from "@/shared/constants/enum";

export const CreateHouseholdSchema = BaseCreateSchema.extend({
  code: z.string().trim().max(50).nullable().optional(),
  name: z
    .string()
    .trim()
    .min(1, "Tên hộ gia đình không được để trống")
    .max(120),
  inviteCode: z.string().trim().max(32).nullable().optional(),
  inviteExpiresAt: DateTransform.nullable().optional(),
  isActive: z.boolean().optional(),
  status: z.nativeEnum(HouseholdStatusEnum).optional(),
  createdById: z.uuid().nullable().optional(),
});

export const UpdateHouseholdSchema = BaseUpdateSchema.extend({
  code: z.string().trim().max(50).nullable().optional(),
  name: z.string().trim().min(1).max(120).optional(),
  inviteCode: z.string().trim().max(32).nullable().optional(),
  inviteExpiresAt: DateTransform.nullable().optional(),
  isActive: z.boolean().optional(),
  status: z.nativeEnum(HouseholdStatusEnum).optional(),
});

export const JoinHouseholdByInviteSchema = z.object({
  inviteCode: z.string().trim().min(4).max(32),
});

export const UpsertHouseholdMemberSchema = z.object({
  userId: z.uuid(),
  role: z
    .nativeEnum(HouseholdMemberRoleEnum)
    .default(HouseholdMemberRoleEnum.MEMBER),
});

export const HouseholdQuerySchema = BaseQuerySchema.extend({
  isActive: z.coerce.boolean().optional(),
  createdById: z.uuid().optional(),
});

export const HouseholdParamsSchema = BaseParamsSchema;

export type CreateHouseholdDto = z.infer<typeof CreateHouseholdSchema>;
export type UpdateHouseholdDto = z.infer<typeof UpdateHouseholdSchema>;
export type JoinHouseholdByInviteDto = z.infer<
  typeof JoinHouseholdByInviteSchema
>;
export type UpsertHouseholdMemberDto = z.infer<
  typeof UpsertHouseholdMemberSchema
>;
export type HouseholdQueryDto = z.infer<typeof HouseholdQuerySchema>;
export type HouseholdParamsDto = z.infer<typeof HouseholdParamsSchema>;
