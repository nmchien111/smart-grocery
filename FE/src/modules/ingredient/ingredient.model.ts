import { Entity } from "@/shared/base/entity";
import { ApiRequestQuery } from "@/shared/interfaces/api";
import { Attribute } from "../attribute";

export interface IngredientQuery extends ApiRequestQuery {
  moreQuery?: any;
}

export interface ExtraUnit extends Entity {
  ingredientId: string;
  ingredient: Ingredient | null;

  unitId: string;
  unit: Attribute | null;

  conversionRate: number;

  defaultCostPerUnit: number;
}

export interface Ingredient extends Entity {
  code: string;
  name: string;

  baseUnitId: string | null;
  baseUnit: Attribute | null;

  defaultCostPerBaseUnit: number;

  // minStock: number | null;

  isActive: boolean;

  extraUnits: ExtraUnit[];

  initialStocks: {
    storeId: string;
    quantity: number;
  }[];

  stockQuantity: number;
  stockValue: number;
}
