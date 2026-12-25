import { zodValidate } from "@/shared/middleware/validation.middleware";
import { Router } from "express";
import { inject, injectable } from "inversify";
import {
  CreateIngredientSchema,
  UpdateIngredientSchema,
  IngredientQuerySchema,
  IngredientParamsSchema,
} from "./ingredient.validator";
import { INGREDIENT_TYPES } from "./ingredient.types";
import { IngredientController } from "./ingredient.controller";
import { permissionMiddleware } from "@/shared/middleware/permission.middleware";

@injectable()
export class IngredientRouter {
  private router: Router;

  constructor(
    @inject(INGREDIENT_TYPES.IngredientController)
    private ingredientController: IngredientController,
  ) {
    this.router = Router();
    this.initializeRoutes();
  }

  private initializeRoutes(): void {
    this.router.get(
      "/",
      permissionMiddleware("ingredient", "read"),
      zodValidate(IngredientQuerySchema, "query"),
      this.ingredientController.getAllWithPagination,
    );

    this.router.post(
      "/",
      permissionMiddleware("ingredient", "create"),
      zodValidate(CreateIngredientSchema, "body"),
      this.ingredientController.create,
    );

    this.router.get(
      "/:id",
      permissionMiddleware("ingredient", "read"),
      zodValidate(IngredientParamsSchema, "params"),
      this.ingredientController.getById,
    );

    this.router.put(
      "/:id",
      permissionMiddleware("ingredient", "update"),
      zodValidate(IngredientParamsSchema, "params"),
      zodValidate(UpdateIngredientSchema, "body"),
      this.ingredientController.update,
    );

    this.router.delete(
      "/:id",
      permissionMiddleware("ingredient", "delete"),
      zodValidate(IngredientParamsSchema, "params"),
      this.ingredientController.delete,
    );
  }

  public getRouter(): Router {
    return this.router;
  }
}
