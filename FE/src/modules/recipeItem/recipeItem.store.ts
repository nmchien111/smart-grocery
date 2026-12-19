import { createBaseStore } from "@/shared/base/createBaseStore";
import { RecipeItem, RecipeItemQuery } from "./recipeItem.model";
import { apiEndpoint } from "@/shared/constants/apiEndpoint";

export const useRecipeItemStore = createBaseStore<RecipeItem, RecipeItemQuery>({
  key: "recipeItems",
  apiUrl: apiEndpoint.recipeItem.base,
});
