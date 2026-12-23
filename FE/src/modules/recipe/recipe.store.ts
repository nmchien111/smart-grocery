import { createBaseStore } from "@/shared/base/createBaseStore";
import { Recipe, RecipeQuery } from "./recipe.model";
import { apiEndpoint } from "@/shared/constants/apiEndpoint";

export const useRecipeStore = createBaseStore<Recipe, RecipeQuery>({
  key: "recipes",
  apiUrl: apiEndpoint.recipe.base,
  permissionModule: "recipe",
});
