import { createBaseStore } from "@/shared/base/createBaseStore";
import { Ingredient, IngredientQuery } from "./ingredient.model";
import { apiEndpoint } from "@/shared/constants/apiEndpoint";

export const useIngredientStore = createBaseStore<Ingredient, IngredientQuery>({
  key: "ingredients",
  apiUrl: apiEndpoint.ingredient.base,
  permissionModule: "ingredient",
});
