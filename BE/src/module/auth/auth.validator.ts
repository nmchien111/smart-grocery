import { AddressSchema, BaseUpdateSchema } from "@/shared/base/BaseValidator";
import { email, z } from "zod";

export const LoginSchema = z.object({
  identifier: z.string().min(1),
  password: z.string().min(1),
});

export const SeenNotificationSchema = z.object({
  ids: z.array(z.number().min(1, "notificationIds.min")),
});

export const RefreshTokenSchema = z.object({
  refreshToken: z.string().optional(),
});

export const PayloadWithEmailSchema = z.object({
  email: z
    .string({
      message: "email.required",
    })
    .email("email.invalid"),
});
export const PayloadWithPasswordSchema = z.object({
  password: z.string().min(6, "password.min").max(128, "password.max"),
  isLogout: z.boolean().optional(),
});

export const VerifyOtpSchema = z.object({
  otp: z.string().min(1, "otp.required").length(6, "otp.length"),
});

export const UpdateAuthSchema = BaseUpdateSchema.extend({
  name: z.string().max(255).optional(),
  email: z.email().optional(),
  phone: z.string().optional(),
  gender: z.boolean().optional(),
  address: z.array(AddressSchema).optional(),
});

export type LoginDto = z.infer<typeof LoginSchema>;
export type SeenNotificationDto = z.infer<typeof SeenNotificationSchema>;
export type RefreshTokenDto = z.infer<typeof RefreshTokenSchema>;
export type PayloadWithEmailDto = z.infer<typeof PayloadWithEmailSchema>;
export type PayloadWithPasswordDto = z.infer<typeof PayloadWithPasswordSchema>;
export type VerifyOtpDto = z.infer<typeof VerifyOtpSchema>;
