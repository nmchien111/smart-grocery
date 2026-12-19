import { Entity } from "@/shared/base/entity";
import { ApiRequestQuery } from "@/shared/interfaces/api";
import { RecipeItem } from "../recipeItem/recipeItem.model";

export interface ModifierOptionQuery extends ApiRequestQuery {
  moreQuery?: any;
}

export interface ModifierOption extends Entity {
  groupId: string;

  name: string;

  defaultSelected: boolean;

  price: number; // Giá bán thêm khi chọn option này

  cost: number | null;

  useRecipe: boolean;

  recipeItems: RecipeItem[];
}

export interface ModifierOptionSnapshot {
  id: string;
  groupId: string;
  name: string;
  price: number;
  cost: number | null;
  useRecipe: boolean;
  group: {
    id: string;
    name: string;
  };
}
