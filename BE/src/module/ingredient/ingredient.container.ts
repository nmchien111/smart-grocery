import { ContainerModule } from "inversify";
import { IngredientController } from "./ingredient.controller";
import { IngredientService } from "./ingredient.service";
import { IngredientRepository } from "./ingredient.repository";
import { INGREDIENT_TYPES } from "./ingredient.types";
import { IngredientRouter } from "./ingredient.route";

const ingredientModule = new ContainerModule((bind) => {
  bind<IngredientController>(INGREDIENT_TYPES.IngredientController).to(IngredientController);
  bind<IngredientService>(INGREDIENT_TYPES.IngredientService).to(IngredientService);
  bind<IngredientRepository>(INGREDIENT_TYPES.IngredientRepository).to(IngredientRepository);
  bind<IngredientRouter>(INGREDIENT_TYPES.IngredientRouter).to(IngredientRouter);
});

export { ingredientModule };
