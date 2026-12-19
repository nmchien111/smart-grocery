import { Attribute } from "../attribute";
import { Ingredient } from "./ingredient.model";

export const collectIngredientUnit = (data?: Ingredient | null): Attribute[] => {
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
