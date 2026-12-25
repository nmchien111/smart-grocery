import { zodValidate } from "@/shared/middleware/validation.middleware";
import { Router } from "express";
import { inject, injectable } from "inversify";
import {
  CreateFridgeItemSchema,
  UpdateFridgeItemSchema,
  FridgeItemQuerySchema,
  FridgeItemParamsSchema,
} from "./fridgeItem.validator";
import { FRIDGE_ITEM_TYPES } from "./fridgeItem.types";
import { FridgeItemController } from "./fridgeItem.controller";
import { permissionMiddleware } from "@/shared/middleware/permission.middleware";

@injectable()
export class FridgeItemRouter {
  private router: Router;

  constructor(
    @inject(FRIDGE_ITEM_TYPES.FridgeItemController)
    private fridgeItemController: FridgeItemController,
  ) {
    this.router = Router();
    this.initializeRoutes();
  }

  private initializeRoutes(): void {
    this.router.get(
      "/",
      permissionMiddleware("fridgeItem", "read"),
      zodValidate(FridgeItemQuerySchema, "query"),
      this.fridgeItemController.getAllWithPagination,
    );

    this.router.post(
      "/",
      permissionMiddleware("fridgeItem", "create"),
      zodValidate(CreateFridgeItemSchema, "body"),
      this.fridgeItemController.create,
    );

    this.router.get(
      "/:id",
      permissionMiddleware("fridgeItem", "read"),
      zodValidate(FridgeItemParamsSchema, "params"),
      this.fridgeItemController.getById,
    );

    this.router.put(
      "/:id",
      permissionMiddleware("fridgeItem", "update"),
      zodValidate(FridgeItemParamsSchema, "params"),
      zodValidate(UpdateFridgeItemSchema, "body"),
      this.fridgeItemController.update,
    );

    this.router.delete(
      "/:id",
      permissionMiddleware("fridgeItem", "delete"),
      zodValidate(FridgeItemParamsSchema, "params"),
      this.fridgeItemController.delete,
    );
  }

  public getRouter(): Router {
    return this.router;
  }
}
