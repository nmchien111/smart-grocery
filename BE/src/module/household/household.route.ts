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
import { ServiceUnavailableError } from "@/shared/types/errors";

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
      zodValidate(HouseholdQuerySchema, "query"),
      this.householdController.getAllWithPagination,
    );

    this.router.post(
      "/",
      zodValidate(CreateHouseholdSchema, "body"),
      this.householdController.create,
    );

    this.router.get(
      "/:id",
      zodValidate(HouseholdParamsSchema, "params"),
      this.householdController.getById,
    );

    this.router.put(
      "/:id",
      zodValidate(HouseholdParamsSchema, "params"),
      zodValidate(UpdateHouseholdSchema, "body"),
      this.householdController.update,
    );

    this.router.delete(
      "/:id",
      zodValidate(HouseholdParamsSchema, "params"),
      (_req, _res, next) => next(new ServiceUnavailableError("Household deletion is not available")),
    );
  }

  public getRouter(): Router {
    return this.router;
  }
}
