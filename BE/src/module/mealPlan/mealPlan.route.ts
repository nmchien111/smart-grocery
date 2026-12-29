import { zodValidate } from "@/shared/middleware/validation.middleware";
import { permissionMiddleware } from "@/shared/middleware/permission.middleware";
import { Router } from "express";
import { inject, injectable } from "inversify";
import { MealPlanController } from "./mealPlan.controller";
import { MEAL_PLAN_TYPES } from "./mealPlan.types";
import {
  AddWeeklyMealItemSchema,
  EditWeeklyMealItemSchema,
  MealPlanParamsSchema,
  WeeklyMealPlanQuerySchema,
  MealPlanRequirementsSchema,
  MealPlanShoppingSchema,
} from "./mealPlan.validator";

@injectable()
export class MealPlanRouter {
  private router: Router;

  constructor(@inject(MEAL_PLAN_TYPES.MealPlanController) private controller: MealPlanController) {
    this.router = Router();
    this.initializeRoutes();
  }

  private initializeRoutes(): void {
    this.router.post(
      "/requirements",
      permissionMiddleware("mealPlan", "read"),
      permissionMiddleware("recipe", "read"),
      permissionMiddleware("fridgeItem", "read"),
      permissionMiddleware("shoppingList", "read"),
      zodValidate(MealPlanRequirementsSchema, "body"),
      this.controller.requirements,
    );
    this.router.post(
      "/requirements/shopping-list",
      permissionMiddleware("mealPlan", "read"),
      permissionMiddleware("recipe", "read"),
      permissionMiddleware("fridgeItem", "read"),
      permissionMiddleware("shoppingList", "read"),
      permissionMiddleware("shoppingList", "create"),
      permissionMiddleware("shoppingList", "update"),
      zodValidate(MealPlanShoppingSchema, "body"),
      this.controller.createShoppingList,
    );
    this.router.get(
      "/",
      permissionMiddleware("mealPlan", "read"),
      zodValidate(WeeklyMealPlanQuerySchema, "query"),
      this.controller.listWeek,
    );
    this.router.post(
      "/items",
      permissionMiddleware("mealPlan", "create"),
      zodValidate(AddWeeklyMealItemSchema, "body"),
      this.controller.addItem,
    );
    this.router.put(
      "/items/:id",
      permissionMiddleware("mealPlan", "update"),
      zodValidate(MealPlanParamsSchema, "params"),
      zodValidate(EditWeeklyMealItemSchema, "body"),
      this.controller.updateItem,
    );
    this.router.delete(
      "/items/:id",
      permissionMiddleware("mealPlan", "delete"),
      zodValidate(MealPlanParamsSchema, "params"),
      this.controller.deleteItem,
    );
  }

  public getRouter(): Router {
    return this.router;
  }
}
