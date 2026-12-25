import { zodValidate } from "@/shared/middleware/validation.middleware";
import { Router } from "express";
import { inject, injectable } from "inversify";
import {
  CreateRecipeSchema,
  UpdateRecipeSchema,
  RecipeQuerySchema,
  RecipeParamsSchema,
} from "./recipe.validator";
import { RECIPE_TYPES } from "./recipe.types";
import { RecipeController } from "./recipe.controller";
import { permissionMiddleware } from "@/shared/middleware/permission.middleware";

@injectable()
export class RecipeRouter {
  private router: Router;

  constructor(
    @inject(RECIPE_TYPES.RecipeController)
    private recipeController: RecipeController,
  ) {
    this.router = Router();
    this.initializeRoutes();
  }

  private initializeRoutes(): void {
    this.router.get(
      "/",
      permissionMiddleware("recipe", "read"),
      zodValidate(RecipeQuerySchema, "query"),
      this.recipeController.getAllWithPagination,
    );

    this.router.post(
      "/",
      permissionMiddleware("recipe", "create"),
      zodValidate(CreateRecipeSchema, "body"),
      this.recipeController.create,
    );

    this.router.get(
      "/:id",
      permissionMiddleware("recipe", "read"),
      zodValidate(RecipeParamsSchema, "params"),
      this.recipeController.getById,
    );

    this.router.put(
      "/:id",
      permissionMiddleware("recipe", "update"),
      zodValidate(RecipeParamsSchema, "params"),
      zodValidate(UpdateRecipeSchema, "body"),
      this.recipeController.update,
    );

    this.router.delete(
      "/:id",
      permissionMiddleware("recipe", "delete"),
      zodValidate(RecipeParamsSchema, "params"),
      this.recipeController.delete,
    );
  }

  public getRouter(): Router {
    return this.router;
  }
}
