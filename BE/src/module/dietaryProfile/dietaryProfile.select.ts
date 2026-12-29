import { UserDietaryProfile } from "@/database/models/UserDietaryProfile";
import { BaseSelect } from "@/shared/base/BaseSelect";
import { FindOptionsRelations, FindOptionsSelect } from "typeorm";

export const DietaryProfileSelectBasic: FindOptionsSelect<UserDietaryProfile> =
  {
    ...BaseSelect,
    userId: true,
    householdId: true,
    dietType: true,
    allergies: true,
    allergiesConfirmed: true,
    dislikedIngredients: true,
    calorieTarget: true,
    heightCm: true,
    weightKg: true,
  activityLevel: true,
  };

export const DietaryProfileSelectFull: FindOptionsSelect<UserDietaryProfile> = {
  ...DietaryProfileSelectBasic,
  user: {
    id: true,
    name: true,
    username: true,
    email: true,
  },
  household: {
    id: true,
    code: true,
    name: true,
    status: true,
  },
};

export const DietaryProfileRelations: FindOptionsRelations<UserDietaryProfile> =
  {
    user: true,
    household: true,
  };
