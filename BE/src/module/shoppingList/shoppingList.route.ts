import { zodValidate } from "@/shared/middleware/validation.middleware";
import { Router } from "express";
import { inject, injectable } from "inversify";
import {
  CreateShoppingListSchema,
  UpdateShoppingListSchema,
  ShoppingListQuerySchema,
  ShoppingListParamsSchema,
  ShoppingListItemParamsSchema,
  ShoppingListItemQuerySchema,
  CreateShoppingListItemSchema,
  UpdateShoppingListItemSchema,
  CompleteShoppingListSchema,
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
      this.shoppingListController.listShoppingLists,
    );

    this.router.post(
      "/",
      permissionMiddleware("shoppingList", "create"),
      zodValidate(CreateShoppingListSchema, "body"),
      this.shoppingListController.createShoppingList,
    );

    this.router.post(
      "/:id/complete",
      permissionMiddleware("shoppingList", "update"),
      permissionMiddleware("fridgeItem", "create"),
      zodValidate(ShoppingListParamsSchema, "params"),
      zodValidate(CompleteShoppingListSchema, "body"),
      this.shoppingListController.completeShoppingList,
    );

    this.router.get(
      "/:id/items",
      permissionMiddleware("shoppingList", "read"),
      zodValidate(ShoppingListParamsSchema, "params"),
      zodValidate(ShoppingListItemQuerySchema, "query"),
      this.shoppingListController.listItems,
    );

    this.router.post(
      "/:id/items",
      permissionMiddleware("shoppingList", "update"),
      zodValidate(ShoppingListParamsSchema, "params"),
      zodValidate(CreateShoppingListItemSchema, "body"),
      this.shoppingListController.createItem,
    );

    this.router.get(
      "/:id/items/:itemId",
      permissionMiddleware("shoppingList", "read"),
      zodValidate(ShoppingListItemParamsSchema, "params"),
      this.shoppingListController.getItem,
    );

    this.router.put(
      "/:id/items/:itemId",
      permissionMiddleware("shoppingList", "update"),
      zodValidate(ShoppingListItemParamsSchema, "params"),
      zodValidate(UpdateShoppingListItemSchema, "body"),
      this.shoppingListController.updateItem,
    );

    this.router.delete(
      "/:id/items/:itemId",
      permissionMiddleware("shoppingList", "update"),
      zodValidate(ShoppingListItemParamsSchema, "params"),
      this.shoppingListController.deleteItem,
    );

    this.router.get(
      "/:id",
      permissionMiddleware("shoppingList", "read"),
      zodValidate(ShoppingListParamsSchema, "params"),
      this.shoppingListController.getShoppingList,
    );

    this.router.put(
      "/:id",
      permissionMiddleware("shoppingList", "update"),
      zodValidate(ShoppingListParamsSchema, "params"),
      zodValidate(UpdateShoppingListSchema, "body"),
      this.shoppingListController.updateShoppingList,
    );

    this.router.delete(
      "/:id",
      permissionMiddleware("shoppingList", "delete"),
      zodValidate(ShoppingListParamsSchema, "params"),
      this.shoppingListController.deleteShoppingList,
    );
  }

  public getRouter(): Router {
    return this.router;
  }
}
