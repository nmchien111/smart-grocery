import { zodValidate } from "@/shared/middleware/validation.middleware";
import { ConsumeFridgeItemSchema } from "./fridgeItem.validator";
import { NextFunction, Request, Response, Router } from "express";
import { inject, injectable } from "inversify";
import {
  FridgeItemQuerySchema,
  FridgeItemParamsSchema,
  MoveFridgeItemLocationSchema,
  WasteFridgeItemSchema,
} from "./fridgeItem.validator";
import { FRIDGE_ITEM_TYPES } from "./fridgeItem.types";
import { FridgeItemController } from "./fridgeItem.controller";
import { permissionMiddleware } from "@/shared/middleware/permission.middleware";
import { ServiceUnavailableError } from "@/shared/types/errors";

const unavailable = (_req: Request, _res: Response, next: NextFunction) =>
  next(new ServiceUnavailableError("Thao tác kho này chưa được hỗ trợ"));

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
      this.fridgeItemController.listForHousehold,
    );

    this.router.post(
      "/",
      permissionMiddleware("fridgeItem", "create"),
      unavailable,
    );

    this.router.get(
      "/:id",
      permissionMiddleware("fridgeItem", "read"),
      zodValidate(FridgeItemParamsSchema, "params"),
      this.fridgeItemController.getForHousehold,
    );

    this.router.put(
      "/:id",
      permissionMiddleware("fridgeItem", "update"),
      zodValidate(FridgeItemParamsSchema, "params"),
      zodValidate(MoveFridgeItemLocationSchema, "body"),
      this.fridgeItemController.updateLocation,
    );

    this.router.put(
      "/:id/consume",
      permissionMiddleware("fridgeItem", "update"),
      zodValidate(FridgeItemParamsSchema, "params"),
      zodValidate(ConsumeFridgeItemSchema, "body"),
      this.fridgeItemController.consume,
    );

    this.router.post(
      "/:id/waste",
      permissionMiddleware("fridgeItem", "update"),
      zodValidate(FridgeItemParamsSchema, "params"),
      zodValidate(WasteFridgeItemSchema, "body"),
      this.fridgeItemController.recordWaste,
    );

    this.router.delete(
      "/:id",
      permissionMiddleware("fridgeItem", "delete"),
      zodValidate(FridgeItemParamsSchema, "params"),
      unavailable,
    );
  }

  public getRouter(): Router {
    return this.router;
  }
}
