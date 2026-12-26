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

export interface IngredientConversion {
  id?: string;
  unitId: string;
  unit?: Attribute | null;
  conversionRate: string;
}

export interface Ingredient extends Entity {
  name: string;

  // Legacy consumers may still reference these fields.
  code?: string;
  isActive?: boolean;
  baseUnitId?: string | null;
  baseUnit?: Attribute | null;
  extraUnits?: ExtraUnit[];
  units?: IngredientConversion[];

  categoryId: string | null;

  defaultShelfLifeDays: number | null;
  storageTip: string | null;

  isVerified: boolean;

  category?: Attribute | null;
}
