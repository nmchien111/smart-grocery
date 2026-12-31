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
import {
  PasswordSchema,
  normalizeEmailInput,
  normalizePhoneInput,
  normalizeUsernameInput,
} from "@/module/auth/auth.validator";
const UsernameSchema = z.preprocess(
  normalizeUsernameInput,
  z
    .string()
    .max(100)
    .refine((value) => !value.toLowerCase().includes("admin"), {
      message: "username.reserved",
    }),
);

export const CreateUserSchema = BaseCreateSchema.extend({
  code: z.string().trim().min(1),
  name: z.string().trim().min(1).max(255),
  username: UsernameSchema.optional(),
  password: PasswordSchema.optional(),
  email: z.preprocess(
    normalizeEmailInput,
    z.string().email().max(255).optional(),
  ),
  phone: z.preprocess(
    normalizePhoneInput,
    z.string().max(32).nullable().optional(),
  ),
  gender: z.enum(GenderEnum).optional(),
  dob: DateTransform.optional(),
  roleId: z.uuid().optional(),
  avatar: z.string().nullable().optional(),
  address: AddressSchema.optional(),
  canLogin: z.boolean(),
  positionId: z.uuid().nullish(),
  weight: z.number().min(0).optional(),
  height: z.number().min(0).optional(),
}).superRefine((data, ctx) => {
  if (!data.canLogin) return;

  if (!data.username) {
    ctx.addIssue({
      code: "custom",
      path: ["username"],
      message: "username.required",
    });
  } else {
    if (!/^\S+$/.test(data.username)) {
      ctx.addIssue({
        code: "custom",
        path: ["username"],
        message: "username.noWhitespace",
      });
    }
    if (data.username.toLowerCase().includes("admin")) {
      ctx.addIssue({
        code: "custom",
        path: ["username"],
        message: "username.reserved",
      });
    }
  }

  if (!data.password) {
    ctx.addIssue({
      code: "custom",
      path: ["password"],
      message: "password.required",
    });
  }
});

export const UpdateUserSchema = BaseUpdateSchema.extend({
  username: UsernameSchema.optional(),
  name: z.string().trim().min(1).max(255).optional(),
  email: z.preprocess(
    normalizeEmailInput,
    z.string().email().max(255).optional(),
  ),
  phone: z.preprocess(
    normalizePhoneInput,
    z.string().max(32).nullable().optional(),
  ),
  gender: z.enum(GenderEnum).optional(),
  dob: DateTransform.optional(),
  roleId: z.uuid().nullable().optional(),
  isActive: z.boolean().optional(),
  avatar: z.string().nullable().optional(),
  address: AddressSchema.optional(),
  canLogin: z.boolean().optional(),
  positionId: z.uuid().nullish(),
  weight: z.number().min(0).optional(),
  height: z.number().min(0).optional(),
});

export const UserQuerySchema = BaseQuerySchema;

export const UserParamsSchema = BaseParamsSchema;

export type CreateUserDto = z.infer<typeof CreateUserSchema>;
export type UpdateUserDto = z.infer<typeof UpdateUserSchema>;
export type UserQueryDto = z.infer<typeof UserQuerySchema>;
export type UserParamsDto = z.infer<typeof UserParamsSchema>;
