import { AddressSchema, BaseUpdateSchema } from "@/shared/base/BaseValidator";
import { GenderEnum } from "@/shared/constants/enum";
import { BirthDateSchema, toBirthDate } from "@/shared/utils/birthDate";
import { z } from "zod";

export const PasswordSchema = z
  .string()
  .min(6, "password.min")
  .max(128, "password.max");

export const normalizeEmailInput = (v: unknown) =>
  typeof v === "string" ? v.trim().toLowerCase() : v;

export const normalizeUsernameInput = (v: unknown) =>
  typeof v === "string" ? v.trim() : v;

export const normalizePhoneInput = (v: unknown) =>
  typeof v === "string" ? v.trim().replace(/[\s.-]/g, "") : v;

export const LoginSchema = z.object({
  identifier: z.string().trim().min(1, "identifier.required"),
  password: z.string().min(1, "password.required"),
});

export const RegisterSchema = z.object({
  name: z.string().trim().min(1, "name.required").max(255, "name.max"),
  email: z.preprocess(
    normalizeEmailInput,
    z
      .string({ message: "email.required" })
      .min(1, "email.required")
      .max(255, "email.max")
      .email("email.invalid"),
  ),
  username: z.preprocess(
    normalizeUsernameInput,
    z
      .string({ message: "username.required" })
      .min(1, "username.required")
      .max(100, "username.max")
      .refine((val) => !/\s/.test(val), {
        message: "username.noWhitespace",
      })
      .refine((val) => !val.toLowerCase().includes("admin"), {
        message: "username.reserved",
      }),
  ),
  password: PasswordSchema.refine((val) => val.trim().length > 0, {
    message: "password.required",
  }).refine((val) => Buffer.byteLength(val, "utf8") <= 72, {
    message: "password.maxBytes",
  }),
});

export const ChangePasswordSchema = z
  .object({
    oldPassword: z.string().min(1, "oldPassword.required"),
    newPassword: PasswordSchema,
    isLogout: z.boolean().optional().default(false),
  })
  .refine((d) => d.oldPassword !== d.newPassword, {
    message: "password.sameAsOld",
    path: ["newPassword"],
  });

export const SeenNotificationSchema = z.object({
  ids: z.array(z.number().min(1, "notificationIds.min")),
});

export const RefreshTokenSchema = z.object({
  refreshToken: z.string().optional(),
});

export const PayloadWithEmailSchema = z.object({
  email: z.preprocess(
    normalizeEmailInput,
    z.string({ message: "email.required" }).email("email.invalid"),
  ),
});

export const PayloadWithPasswordSchema = z.object({
  password: PasswordSchema,
  isLogout: z.boolean().optional(),
});

export const VerifyOtpSchema = z.object({
  otp: z.string().min(1, "otp.required").length(6, "otp.length"),
});

export const UpdateAuthSchema = BaseUpdateSchema.extend({
  name: z.string().trim().min(1).max(255).optional(),
  email: z.preprocess(
    normalizeEmailInput,
    z.string().email("email.invalid").max(255).optional(),
  ),
  phone: z.preprocess(normalizePhoneInput, z.string().max(32).nullable().optional()),
  gender: z.enum(GenderEnum).nullable().optional(),
  dob: BirthDateSchema.transform(toBirthDate).nullable().optional(),
  address: z.array(AddressSchema).optional(),
});

export type RegisterDto = z.infer<typeof RegisterSchema>;
export type LoginDto = z.infer<typeof LoginSchema>;
export type ChangePasswordDto = z.infer<typeof ChangePasswordSchema>;
export type UpdateAuthDto = z.infer<typeof UpdateAuthSchema>;
export type SeenNotificationDto = z.infer<typeof SeenNotificationSchema>;
export type RefreshTokenDto = z.infer<typeof RefreshTokenSchema>;
export type PayloadWithEmailDto = z.infer<typeof PayloadWithEmailSchema>;
export type PayloadWithPasswordDto = z.infer<typeof PayloadWithPasswordSchema>;
export type VerifyOtpDto = z.infer<typeof VerifyOtpSchema>;
