import { zodValidate } from "@/shared/middleware/validation.middleware";
import { NextFunction, Request, Response, Router } from "express";
import { inject, injectable } from "inversify";
import {
  InventoryTransactionQuerySchema,
  InventoryTransactionParamsSchema,
} from "./inventoryTransaction.validator";
import { INVENTORY_TRANSACTION_TYPES } from "./inventoryTransaction.types";
import { InventoryTransactionController } from "./inventoryTransaction.controller";
import { permissionMiddleware } from "@/shared/middleware/permission.middleware";
import { ServiceUnavailableError } from "@/shared/types/errors";

const unavailable = (_req: Request, _res: Response, next: NextFunction) =>
  next(new ServiceUnavailableError("Không hỗ trợ thay đổi trực tiếp lịch sử kho"));

@injectable()
export class InventoryTransactionRouter {
  private router: Router;

  constructor(
    @inject(INVENTORY_TRANSACTION_TYPES.InventoryTransactionController)
    private inventoryTransactionController: InventoryTransactionController,
  ) {
    this.router = Router();
    this.initializeRoutes();
  }

  private initializeRoutes(): void {
    this.router.get(
      "/",
      permissionMiddleware("inventoryTransaction", "read"),
      zodValidate(InventoryTransactionQuerySchema, "query"),
      this.inventoryTransactionController.listForHousehold,
    );

    this.router.post(
      "/",
      permissionMiddleware("inventoryTransaction", "create"),
      unavailable,
    );

    this.router.get(
      "/:id",
      permissionMiddleware("inventoryTransaction", "read"),
      zodValidate(InventoryTransactionParamsSchema, "params"),
      this.inventoryTransactionController.getForHousehold,
    );

    this.router.put(
      "/:id",
      permissionMiddleware("inventoryTransaction", "update"),
      unavailable,
    );

    this.router.delete(
      "/:id",
      permissionMiddleware("inventoryTransaction", "delete"),
      unavailable,
    );
  }

  public getRouter(): Router {
    return this.router;
  }
}
