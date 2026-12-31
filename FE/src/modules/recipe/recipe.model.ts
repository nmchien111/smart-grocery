import { Entity } from "@/shared/base/entity";
import { ApiRequestQuery } from "@/shared/interfaces/api";
import { Attribute } from "../attribute";
import { Ingredient } from "../ingredient";

export interface RecipeQuery extends ApiRequestQuery {
  moreQuery?: any;
}

export interface RecipeIngredient {
  id?: string;
  recipeId?: string;
  ingredientId: string;
  unitId: string | null;
  quantity: number | string;
  isOptional?: boolean;
  note?: string | null;
  recipe?: Recipe;
  ingredient?: Ingredient;
  unit?: Attribute | null;
}

export interface Recipe extends Entity {
  code: string;

  name: string;

  description: string | null;

  instructions: string;

  prepTimeMinutes: number | null;

  cookTimeMinutes: number | null;

  servings: number;

  imageUrl: string | null;

  isPopular: boolean;

  ingredients?: RecipeIngredient[];
}

/** Mỗi dòng là một bước; tách cả số thứ tự viết liền ("… 2. …") và bỏ số người dùng tự gõ */
export const getSteps = (instructions: string) =>
  instructions
    .split(/\n+|(?<=[.!?;])\s+(?=(?:\d{1,2}[.)]|bước\s*\d+\s*[:.)])\s)/i)
    .map((line) => line.replace(/^\s*(?:bước\s*\d+\s*[:.)-]?|\d+\s*[.)]\s|[-•]\s)\s*/i, "").trim())
    .filter(Boolean);

export const getTotalMinutes = (recipe: Recipe) =>
  (recipe.prepTimeMinutes ?? 0) + (recipe.cookTimeMinutes ?? 0);
