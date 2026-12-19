import { z } from "zod";
import {
  BaseQuerySchema,
  BaseParamsSchema,
  DateTransform,
  BaseCreateSchema,
  BaseUpdateSchema,
  AddressSchema,
} from "@/shared/base/BaseValidator";
import { GenderEnum } from "@/shared/constants/enum";

export const CreateUserSchema = BaseCreateSchema.extend({
  code: z.string(),
  name: z.string().max(255),
  username: z.string().max(100).optional(),
  password: z.string().max(255).optional(),
  email: z.email().max(255).optional(),
  phone: z.string().max(255).optional(),
  gender: z.enum(GenderEnum).optional(),
  dob: DateTransform.optional(),
  roleId: z.uuid().optional(),
  avatar: z.string().nullable().optional(),
  address: AddressSchema.optional(),
  canLogin: z.boolean(),
  positionId: z.uuid().nullish(),
}).refine((data) => {
  if (!data.canLogin) return true;

  if (!data.username) return false;
  if (!data.password) return false;
  /// username không được chứa khoảng trắng, chuỗi admin
  const usernameRegex = /^\S+$/;
  return (
    usernameRegex.test(data.username) &&
    data.username.toLowerCase().includes("admin") === false
  );
});

export const UpdateUserSchema = BaseUpdateSchema.extend({
  username: z.string().max(100).optional(),
  name: z.string().max(255).optional(),
  email: z.email().max(255).optional(),
  phone: z.string().max(255).optional(),
  gender: z.enum(GenderEnum).optional(),
  dob: DateTransform.optional(),
  roleId: z.uuid().nullable().optional(),
  isActive: z.boolean().optional(),
  avatar: z.string().nullable().optional(),
  address: AddressSchema.optional(),
  canLogin: z.boolean().optional(),
  positionId: z.uuid().nullish(),
});

export const UserQuerySchema = BaseQuerySchema;

export const UserParamsSchema = BaseParamsSchema;

export type CreateUserDto = z.infer<typeof CreateUserSchema>;
export type UpdateUserDto = z.infer<typeof UpdateUserSchema>;
export type UserQueryDto = z.infer<typeof UserQuerySchema>;
export type UserParamsDto = z.infer<typeof UserParamsSchema>;
