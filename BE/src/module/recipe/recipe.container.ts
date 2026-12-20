import { ContainerModule } from "inversify";
import { RecipeController } from "./recipe.controller";
import { RecipeService } from "./recipe.service";
import { RecipeRepository } from "./recipe.repository";
import { RECIPE_TYPES } from "./recipe.types";
import { RecipeRouter } from "./recipe.route";

const recipeModule = new ContainerModule((bind) => {
  bind<RecipeController>(RECIPE_TYPES.RecipeController).to(RecipeController);
  bind<RecipeService>(RECIPE_TYPES.RecipeService).to(RecipeService);
  bind<RecipeRepository>(RECIPE_TYPES.RecipeRepository).to(RecipeRepository);
  bind<RecipeRouter>(RECIPE_TYPES.RecipeRouter).to(RecipeRouter);
});

export { recipeModule };
