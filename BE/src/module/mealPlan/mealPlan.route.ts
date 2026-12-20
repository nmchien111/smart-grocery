import { zodValidate } from "@/shared/middleware/validation.middleware";
import { Router } from "express";
import { inject, injectable } from "inversify";
import {
  CreateMealPlanSchema,
  UpdateMealPlanSchema,
  MealPlanQuerySchema,
  MealPlanParamsSchema,
} from "./mealPlan.validator";
import { MEAL_PLAN_TYPES } from "./mealPlan.types";
import { MealPlanController } from "./mealPlan.controller";
import { permissionMiddleware } from "@/shared/middleware/permission.middleware";

@injectable()
export class MealPlanRouter {
  private router: Router;

  constructor(
    @inject(MEAL_PLAN_TYPES.MealPlanController)
    private mealPlanController: MealPlanController,
  ) {
    this.router = Router();
    this.initializeRoutes();
  }

  private initializeRoutes(): void {
    this.router.get(
      "/",
      permissionMiddleware("mealPlan", "read"),
      zodValidate(MealPlanQuerySchema, "query"),
      this.mealPlanController.getAllWithPagination,
    );

    this.router.post(
      "/",
      permissionMiddleware("mealPlan", "create"),
      zodValidate(CreateMealPlanSchema, "body"),
      this.mealPlanController.create,
    );

    this.router.get(
      "/:id",
      permissionMiddleware("mealPlan", "read"),
      zodValidate(MealPlanParamsSchema, "params"),
      this.mealPlanController.getById,
    );

    this.router.put(
      "/:id",
      permissionMiddleware("mealPlan", "update"),
      zodValidate(MealPlanParamsSchema, "params"),
      zodValidate(UpdateMealPlanSchema, "body"),
      this.mealPlanController.update,
    );

    this.router.delete(
      "/:id",
      permissionMiddleware("mealPlan", "delete"),
      zodValidate(MealPlanParamsSchema, "params"),
      this.mealPlanController.delete,
    );
  }

  public getRouter(): Router {
    return this.router;
  }
}
