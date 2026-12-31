import dayjs from "dayjs";
import { ActivityLevelEnum, GenderEnum } from "@/shared/constants/enum";

export interface BodyMetrics {
  dob?: Date | string | null;
  gender?: GenderEnum | null;
  heightCm?: number | null;
  weightKg?: number | null;
  activityLevel?: ActivityLevelEnum | null;
}

const activityFactors: Record<ActivityLevelEnum, number> = {
  [ActivityLevelEnum.SEDENTARY]: 1.2,
  [ActivityLevelEnum.LIGHT]: 1.375,
  [ActivityLevelEnum.MODERATE]: 1.55,
  [ActivityLevelEnum.ACTIVE]: 1.725,
  [ActivityLevelEnum.VERY_ACTIVE]: 1.9,
};

export function calculateBmi({ heightCm, weightKg }: BodyMetrics) {
  if (!heightCm || !weightKg) return null;
  return Math.round((weightKg / (heightCm / 100) ** 2) * 10) / 10;
}

// Asian (WPRO) thresholds.
export function getBmiCategory(bmi: number) {
  if (bmi < 18.5) return "underweight";
  if (bmi < 23) return "normal";
  if (bmi < 25) return "overweight";
  return "obese";
}

/** Mifflin-St Jeor TDEE; only meaningful for adults with a male/female gender. */
export function calculateDailyCalories({ dob, gender, heightCm, weightKg, activityLevel }: BodyMetrics) {
  if (!dob || !heightCm || !weightKg || !activityLevel) return null;
  if (gender !== GenderEnum.MALE && gender !== GenderEnum.FEMALE) return null;
  const age = dayjs().diff(dayjs(dob), "year");
  if (age < 18) return null;
  const bmr = 10 * weightKg + 6.25 * heightCm - 5 * age + (gender === GenderEnum.MALE ? 5 : -161);
  return Math.round(bmr * activityFactors[activityLevel]);
}
