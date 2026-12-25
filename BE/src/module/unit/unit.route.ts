import { zodValidate } from "@/shared/middleware/validation.middleware";
import { Router } from "express";
import { inject, injectable } from "inversify";
import {
  CreateUnitSchema,
  UpdateUnitSchema,
  UnitQuerySchema,
  UnitParamsSchema,
} from "./unit.validator";
import { UNIT_TYPES } from "./unit.types";
import { UnitController } from "./unit.controller";
import { permissionMiddleware } from "@/shared/middleware/permission.middleware";

@injectable()
export class UnitRouter {
  private router: Router;

  constructor(
    @inject(UNIT_TYPES.UnitController)
    private unitController: UnitController,
  ) {
    this.router = Router();
    this.initializeRoutes();
  }

  private initializeRoutes(): void {
    this.router.get(
      "/",
      permissionMiddleware("unit", "read"),
      zodValidate(UnitQuerySchema, "query"),
      this.unitController.getAllWithPagination,
    );

    this.router.post(
      "/",
      permissionMiddleware("unit", "create"),
      zodValidate(CreateUnitSchema, "body"),
      this.unitController.create,
    );

    this.router.get(
      "/:id",
      permissionMiddleware("unit", "read"),
      zodValidate(UnitParamsSchema, "params"),
      this.unitController.getById,
    );

    this.router.put(
      "/:id",
      permissionMiddleware("unit", "update"),
      zodValidate(UnitParamsSchema, "params"),
      zodValidate(UpdateUnitSchema, "body"),
      this.unitController.update,
    );

    this.router.delete(
      "/:id",
      permissionMiddleware("unit", "delete"),
      zodValidate(UnitParamsSchema, "params"),
      this.unitController.delete,
    );
  }

  public getRouter(): Router {
    return this.router;
  }
}
