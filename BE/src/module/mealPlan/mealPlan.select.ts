import { MealPlan } from "@/database/models/MealPlan";
import { FindOptionsRelations, FindOptionsSelect } from "typeorm";

export const MealPlanSelectBasic: FindOptionsSelect<MealPlan> = {
  id: true,
  createdAt: true,
  updatedAt: true,
  name: true,
  householdId: true,
  startDate: true,
  endDate: true,
  note: true,
};

export const MealPlanSelectFull: FindOptionsSelect<MealPlan> = {
  ...MealPlanSelectBasic,
  household: {
    id: true,
    code: true,
    name: true,
    status: true,
  },
  items: {
    id: true,
    mealPlanId: true,
    recipeId: true,
    date: true,
    mealType: true,
    servings: true,
    note: true,
    createdAt: true,
    updatedAt: true,
    recipe: {
      id: true,
      name: true,
    },
  },
};

export const MealPlanRelations: FindOptionsRelations<MealPlan> = {
  household: true,
  items: {
    recipe: true,
  },
};
