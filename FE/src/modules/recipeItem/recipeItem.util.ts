import { Ingredient } from "../ingredient";
import { RecipeItem } from "./recipeItem.model";

export function collectUseRecipeOptions<
  T extends {
    useRecipe?: boolean;
    name?: string;
  },
>(data?: T[]): (T & { idx: number })[] {
  return (
    (data || [])
      ?.map((opt, idx) => ({
        ...opt,
        idx,
      }))
      .filter((opt) => !!opt?.useRecipe && !!opt.name) || []
  );
}

export function collectIngredient(data?: RecipeItem[]): Ingredient[] {
  const ingredients: Ingredient[] = [];

  data?.forEach((item) => {
    if (item.ingredient) {
      ingredients.push(item.ingredient);
    }
  });

  return ingredients;
}
