import { zodValidate } from "@/shared/middleware/validation.middleware";
import { Router } from "express";
import { inject, injectable } from "inversify";
import {
  CreateDietaryProfileSchema,
  UpdateDietaryProfileSchema,
  DietaryProfileQuerySchema,
  DietaryProfileParamsSchema,
} from "./dietaryProfile.validator";
import { DIETARY_PROFILE_TYPES } from "./dietaryProfile.types";
import { DietaryProfileController } from "./dietaryProfile.controller";
import { permissionMiddleware } from "@/shared/middleware/permission.middleware";

@injectable()
export class DietaryProfileRouter {
  private router: Router;

  constructor(
    @inject(DIETARY_PROFILE_TYPES.DietaryProfileController)
    private dietaryProfileController: DietaryProfileController,
  ) {
    this.router = Router();
    this.initializeRoutes();
  }

  private initializeRoutes(): void {
    this.router.get(
      "/",
      permissionMiddleware("dietaryProfile", "read"),
      zodValidate(DietaryProfileQuerySchema, "query"),
      this.dietaryProfileController.getAllWithPagination,
    );

    this.router.post(
      "/",
      permissionMiddleware("dietaryProfile", "create"),
      zodValidate(CreateDietaryProfileSchema, "body"),
      this.dietaryProfileController.create,
    );

    this.router.get(
      "/:id",
      permissionMiddleware("dietaryProfile", "read"),
      zodValidate(DietaryProfileParamsSchema, "params"),
      this.dietaryProfileController.getById,
    );

    this.router.put(
      "/:id",
      permissionMiddleware("dietaryProfile", "update"),
      zodValidate(DietaryProfileParamsSchema, "params"),
      zodValidate(UpdateDietaryProfileSchema, "body"),
      this.dietaryProfileController.update,
    );

    this.router.delete(
      "/:id",
      permissionMiddleware("dietaryProfile", "delete"),
      zodValidate(DietaryProfileParamsSchema, "params"),
      this.dietaryProfileController.delete,
    );
  }

  public getRouter(): Router {
    return this.router;
  }
}
