import { z } from "zod";
import {
  BaseQuerySchema,
  BaseParamsSchema,
  BaseCreateSchema,
  BaseUpdateSchema,
} from "@/shared/base/BaseValidator";
import { ActivityLevelEnum, DietTypeEnum, GenderEnum } from "@/shared/constants/enum";
import { BirthDateSchema } from "@/shared/utils/birthDate";

const StringListSchema = z.array(z.string().trim().min(1).max(150)).max(50);
const HeightSchema = z.number().min(30).max(272).multipleOf(0.1).nullable().optional();
const WeightSchema = z.number().min(1).max(500).multipleOf(0.1).nullable().optional();
const ActivityLevelSchema = z.enum(ActivityLevelEnum).nullable().optional();

export const PersonalDietaryProfileSchema = z.object({
  dietType: z.nativeEnum(DietTypeEnum),
  allergies: StringListSchema,
  allergiesConfirmed: z.boolean(),
  dislikedIngredients: StringListSchema,
  calorieTarget: z.number().int().min(0).max(20000).nullable(),
  heightCm: HeightSchema,
  weightKg: WeightSchema,
  activityLevel: ActivityLevelSchema,
});

export const DietaryOnboardingSchema = z.object({
  dob: BirthDateSchema,
  gender: z.enum(GenderEnum),
  heightCm: HeightSchema.unwrap().unwrap(),
  weightKg: WeightSchema.unwrap().unwrap(),
  activityLevel: z.enum(ActivityLevelEnum),
  allergies: StringListSchema,
  allergiesConfirmed: z.literal(true),
});

export const DietaryMemberParamsSchema = z.object({
  memberId: z.uuid(),
});

export const DietaryAiConsentSchema = z.object({
  consent: z.boolean(),
});

export const CreateDietaryProfileSchema = BaseCreateSchema.extend({
  activityLevel: ActivityLevelSchema,
  heightCm: HeightSchema,
  weightKg: WeightSchema,
  userId: z.uuid().nullable().optional(),
  householdId: z.uuid().nullable().optional(),
  dietType: z.nativeEnum(DietTypeEnum).optional(),
  allergies: StringListSchema.optional(),
  allergiesConfirmed: z.boolean().optional(),
  dislikedIngredients: StringListSchema.optional(),
  calorieTarget: z.number().int().min(0).max(20000).nullable().optional(),
});

export const UpdateDietaryProfileSchema = BaseUpdateSchema.extend({
  activityLevel: ActivityLevelSchema,
  heightCm: HeightSchema,
  weightKg: WeightSchema,
  userId: z.uuid().nullable().optional(),
  householdId: z.uuid().nullable().optional(),
  dietType: z.nativeEnum(DietTypeEnum).optional(),
  allergies: StringListSchema.optional(),
  allergiesConfirmed: z.boolean().optional(),
  dislikedIngredients: StringListSchema.optional(),
  calorieTarget: z.number().int().min(0).max(20000).nullable().optional(),
});

export const DietaryProfileQuerySchema = BaseQuerySchema.extend({
  userId: z.uuid().optional(),
  householdId: z.uuid().optional(),
  dietType: z.nativeEnum(DietTypeEnum).optional(),
});

export const DietaryProfileParamsSchema = BaseParamsSchema;

export type CreateDietaryProfileDto = z.infer<
  typeof CreateDietaryProfileSchema
>;
export type UpdateDietaryProfileDto = z.infer<
  typeof UpdateDietaryProfileSchema
>;
export type DietaryProfileQueryDto = z.infer<typeof DietaryProfileQuerySchema>;
export type DietaryProfileParamsDto = z.infer<
  typeof DietaryProfileParamsSchema
>;
export type PersonalDietaryProfileDto = z.infer<typeof PersonalDietaryProfileSchema>;
export type DietaryOnboardingDto = z.infer<typeof DietaryOnboardingSchema>;
