import { MealPlan } from "@/database/models/MealPlan";
import { BaseSelect } from "@/shared/base/BaseSelect";
import { FindOptionsRelations, FindOptionsSelect } from "typeorm";

export const MealPlanSelectBasic: FindOptionsSelect<MealPlan> = {
  ...BaseSelect,

};

export const MealPlanSelectFull: FindOptionsSelect<MealPlan> = {
  ...MealPlanSelectBasic,

};

export const MealPlanRelations: FindOptionsRelations<MealPlan> = {

};
