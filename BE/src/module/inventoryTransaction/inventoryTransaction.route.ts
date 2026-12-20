import { zodValidate } from "@/shared/middleware/validation.middleware";
import { Router } from "express";
import { inject, injectable } from "inversify";
import {
  CreateInventoryTransactionSchema,
  UpdateInventoryTransactionSchema,
  InventoryTransactionQuerySchema,
  InventoryTransactionParamsSchema,
} from "./inventoryTransaction.validator";
import { INVENTORY_TRANSACTION_TYPES } from "./inventoryTransaction.types";
import { InventoryTransactionController } from "./inventoryTransaction.controller";
import { permissionMiddleware } from "@/shared/middleware/permission.middleware";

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
      this.inventoryTransactionController.getAllWithPagination,
    );

    this.router.post(
      "/",
      permissionMiddleware("inventoryTransaction", "create"),
      zodValidate(CreateInventoryTransactionSchema, "body"),
      this.inventoryTransactionController.create,
    );

    this.router.get(
      "/:id",
      permissionMiddleware("inventoryTransaction", "read"),
      zodValidate(InventoryTransactionParamsSchema, "params"),
      this.inventoryTransactionController.getById,
    );

    this.router.put(
      "/:id",
      permissionMiddleware("inventoryTransaction", "update"),
      zodValidate(InventoryTransactionParamsSchema, "params"),
      zodValidate(UpdateInventoryTransactionSchema, "body"),
      this.inventoryTransactionController.update,
    );

    this.router.delete(
      "/:id",
      permissionMiddleware("inventoryTransaction", "delete"),
      zodValidate(InventoryTransactionParamsSchema, "params"),
      this.inventoryTransactionController.delete,
    );
  }

  public getRouter(): Router {
    return this.router;
  }
}
