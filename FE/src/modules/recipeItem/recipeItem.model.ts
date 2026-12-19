import { Entity } from "@/shared/base/entity";
import { ApiRequestQuery } from "@/shared/interfaces/api";
import { Ingredient } from "../ingredient";
import { Attribute, AttributeSnapshot } from "../attribute";

export interface RecipeItemQuery extends ApiRequestQuery {
  storeId?: string;
}

export interface RecipeItem extends Entity {
  variantId: string | null;
  modifierOptionId: string | null;

  ingredientId: string;
  ingredient: Ingredient;

  quantity: number;

  unitId: string | null;
  unitSnapshot: AttributeSnapshot | null;
  unit: Attribute | null;

  conversionRate: number;
}
