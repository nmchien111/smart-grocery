import { zodValidate } from "@/shared/middleware/validation.middleware";
import { Router } from "express";
import { inject, injectable } from "inversify";
import {
  CreateShoppingListSchema,
  UpdateShoppingListSchema,
  ShoppingListQuerySchema,
  ShoppingListParamsSchema,
} from "./shoppingList.validator";
import { SHOPPING_LIST_TYPES } from "./shoppingList.types";
import { ShoppingListController } from "./shoppingList.controller";
import { permissionMiddleware } from "@/shared/middleware/permission.middleware";

@injectable()
export class ShoppingListRouter {
  private router: Router;

  constructor(
    @inject(SHOPPING_LIST_TYPES.ShoppingListController)
    private shoppingListController: ShoppingListController,
  ) {
    this.router = Router();
    this.initializeRoutes();
  }

  private initializeRoutes(): void {
    this.router.get(
      "/",
      permissionMiddleware("shoppingList", "read"),
      zodValidate(ShoppingListQuerySchema, "query"),
      this.shoppingListController.getAllWithPagination,
    );

    this.router.post(
      "/",
      permissionMiddleware("shoppingList", "create"),
      zodValidate(CreateShoppingListSchema, "body"),
      this.shoppingListController.create,
    );

    this.router.get(
      "/:id",
      permissionMiddleware("shoppingList", "read"),
      zodValidate(ShoppingListParamsSchema, "params"),
      this.shoppingListController.getById,
    );

    this.router.put(
      "/:id",
      permissionMiddleware("shoppingList", "update"),
      zodValidate(ShoppingListParamsSchema, "params"),
      zodValidate(UpdateShoppingListSchema, "body"),
      this.shoppingListController.update,
    );

    this.router.delete(
      "/:id",
      permissionMiddleware("shoppingList", "delete"),
      zodValidate(ShoppingListParamsSchema, "params"),
      this.shoppingListController.delete,
    );
  }

  public getRouter(): Router {
    return this.router;
  }
}
