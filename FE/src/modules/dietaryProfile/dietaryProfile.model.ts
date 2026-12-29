import type { ActivityLevelEnum, DietTypeEnum } from "@/shared/constants/enum";

export interface DietaryProfileInput {
  dietType: DietTypeEnum;
  allergies: string[];
  allergiesConfirmed: boolean;
  dislikedIngredients: string[];
  calorieTarget: number | null;
  heightCm: number | null;
  weightKg: number | null;
  activityLevel: ActivityLevelEnum | null;
}

export interface DietaryProfile extends DietaryProfileInput {
  id: string;
}
