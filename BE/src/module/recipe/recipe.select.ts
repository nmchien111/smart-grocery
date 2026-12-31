import { Recipe } from "@/database/models/Recipe";
import { BaseSelect } from "@/shared/base/BaseSelect";
import { FindOptionsRelations, FindOptionsSelect } from "typeorm";

export const RecipeSelectBasic: FindOptionsSelect<Recipe> = {
  ...BaseSelect,
  code: true,
  name: true,
  description: true,
  instructions: true,
  prepTimeMinutes: true,
  cookTimeMinutes: true,
  servings: true,
  imageUrl: true,
  isPopular: true,
};

export const RecipeSelectFull: FindOptionsSelect<Recipe> = {
  ...RecipeSelectBasic,
  ingredients: {
    id: true,
    recipeId: true,
    ingredientId: true,
    unitId: true,
    quantity: true,
    isOptional: true,
    note: true,
    ingredient: { id: true, name: true },
    unit: { id: true, name: true },
  },
};

export const RecipeRelations: FindOptionsRelations<Recipe> = {
  ingredients: { ingredient: true, unit: true },
};