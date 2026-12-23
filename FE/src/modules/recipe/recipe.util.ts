import { Attribute } from "../attribute";
import { Recipe } from "./recipe.model";

export const collectRecipeUnit = (data?: Recipe | null): Attribute[] => {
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
