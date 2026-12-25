import { Attribute } from "../attribute";
import { ShoppingList } from "./shoppingList.model";

export const collectShoppingListUnit = (data?: ShoppingList | null): Attribute[] => {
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
