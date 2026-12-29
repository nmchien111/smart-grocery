import { inject, injectable } from "inversify";
import { NextFunction, Request, Response, Router } from "express";
import { permissionMiddleware } from "@/shared/middleware/permission.middleware";
import { zodValidate } from "@/shared/middleware/validation.middleware";
import { AI_TYPES } from "./ai.types";
import { MealPlanAiController } from "./mealPlanAi.controller";
import { ConfirmMealPlanSchema, SuggestMealPlanSchema } from "./mealPlanAi.validator";

@injectable()
export class MealPlanAiRouter {
  private router = Router();

  constructor(@inject(AI_TYPES.MealPlanAiController) private controller: MealPlanAiController) {
    const noStore = (_req: Request, res: Response, next: NextFunction) => {
      res.set("Cache-Control", "no-store");
      next();
    };
    this.router.post("/ai-suggest", noStore, permissionMiddleware("ai", "read"), permissionMiddleware("mealPlan", "read"),
      zodValidate(SuggestMealPlanSchema, "body"),
      (req, res, next) => req.body.includeFridgeContext
        ? permissionMiddleware("fridgeItem", "read")(req, res, next)
        : next(),
      this.controller.suggest);
    this.router.post("/ai-confirm", noStore, permissionMiddleware("mealPlan", "create"),
      zodValidate(ConfirmMealPlanSchema, "body"), this.controller.confirm);
  }

  getRouter(): Router {
    return this.router;
  }
}
