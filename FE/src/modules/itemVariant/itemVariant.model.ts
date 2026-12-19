import { Entity } from "@/shared/base/entity";
import { ApiRequestQuery } from "@/shared/interfaces/api";
import { RecipeItem } from "../recipeItem/recipeItem.model";

export interface ItemVariantQuery extends ApiRequestQuery {
  moreQuery?: any;
}

export interface ItemVariant extends Entity {
  itemId: string;

  code: string;
  name: string;

  price: number;

  cost: number | null;

  useRecipe: boolean;

  recipeItems: RecipeItem[];
}

export interface ItemVariantSnapshot {
  id: string;
  itemId: string;
  code: string;
  name: string;
  price: number;
  cost: number | null;
  useRecipe: boolean;
  item: {
    id: string;
    name: string;
  };
}
