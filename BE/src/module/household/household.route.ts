import { zodValidate } from "@/shared/middleware/validation.middleware";
import { Router } from "express";
import { inject, injectable } from "inversify";
import {
  CreateHouseholdSchema,
  UpdateHouseholdSchema,
  HouseholdParamsSchema,
  HouseholdQuerySchema,
} from "./household.validator";
import { HOUSEHOLD_TYPES } from "./household.types";
import { HouseholdController } from "./household.controller";
import { permissionMiddleware } from "@/shared/middleware/permission.middleware";

@injectable()
export class HouseholdRouter {
  private router: Router;

  constructor(
    @inject(HOUSEHOLD_TYPES.HouseholdController)
    private householdController: HouseholdController,
  ) {
    this.router = Router();
    this.initializeRoutes();
  }

  private initializeRoutes(): void {
    this.router.get(
      "/",
      permissionMiddleware("household", "read"),
      zodValidate(HouseholdQuerySchema, "query"),
      this.householdController.getAllWithPagination,
    );

    this.router.post(
      "/",
      permissionMiddleware("household", "create"),
      zodValidate(CreateHouseholdSchema, "body"),
      this.householdController.create,
    );

    this.router.get(
      "/:id",
      permissionMiddleware("household", "read"),
      zodValidate(HouseholdParamsSchema, "params"),
      this.householdController.getById,
    );

    this.router.put(
      "/:id",
      permissionMiddleware("household", "update"),
      zodValidate(HouseholdParamsSchema, "params"),
      zodValidate(UpdateHouseholdSchema, "body"),
      this.householdController.update,
    );

    this.router.delete(
      "/:id",
      permissionMiddleware("household", "delete"),
      zodValidate(HouseholdParamsSchema, "params"),
      this.householdController.delete,
    );
  }

  public getRouter(): Router {
    return this.router;
  }
}
