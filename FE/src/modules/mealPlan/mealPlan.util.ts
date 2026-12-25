import { Attribute } from "../attribute";
import { MealPlan } from "./mealPlan.model";

export const collectMealPlanUnit = (data?: MealPlan | null): Attribute[] => {
  if (!data) return [];

  const units: Attribute[] = [];

  if (data.baseUnit) {
    units.push(data.baseUnit);
  }

  (data.extraUnits || []).forEach((extraUnit) => {
    if (extraUnit.unit) {
      units.push(extraUnit.unit);
    }
  });

  return units;
};
