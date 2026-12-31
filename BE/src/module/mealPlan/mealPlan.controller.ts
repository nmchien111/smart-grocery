import { injectable, inject } from "inversify";
import { Request, Response } from "express";
import { MealPlan } from "@/database/models/MealPlan";
import { getShoppingUserId } from "@/module/shoppingList/shoppingList.access";
import { BaseController } from "@/shared/base/BaseController";
import { asyncHandler, sendResponse } from "@/shared/utils/controller.utils";
import { MealPlanService } from "./mealPlan.service";
import { MEAL_PLAN_TYPES } from "./mealPlan.types";
import { WeeklyMealPlanQuerySchema } from "./mealPlan.validator";
import { createMealPlanShoppingList, previewMealPlanRequirements } from "./mealPlan.requirements";

@injectable()
export class MealPlanController extends BaseController<MealPlan> {
  constructor(@inject(MEAL_PLAN_TYPES.MealPlanService) protected service: MealPlanService) {
    super();
  }

  listWeek = asyncHandler(async (req: Request, res: Response) => {
    const { weekStart } = WeeklyMealPlanQuerySchema.parse(req.query);
    const data = await this.service.listWeekForUser(getShoppingUserId(req), weekStart);
    sendResponse({ res, data });
  });

  requirements = asyncHandler(async (req: Request, res: Response) => {
    const data = await previewMealPlanRequirements(getShoppingUserId(req), req.body);
    sendResponse({ res, data });
  });

  createShoppingList = asyncHandler(async (req: Request, res: Response) => {
    const data = await createMealPlanShoppingList(getShoppingUserId(req), req.body);
    sendResponse({ res, data, statusCode: 201 });
  });

  addItem = asyncHandler(async (req: Request, res: Response) => {
    const data = await this.service.addItemForUser(getShoppingUserId(req), req.body);
    sendResponse({ res, data, statusCode: 201 });
  });

  updateItem = asyncHandler(async (req: Request, res: Response) => {
    const data = await this.service.updateItemForUser(getShoppingUserId(req), req.params.id, req.body);
    sendResponse({ res, data });
  });

  deleteItem = asyncHandler(async (req: Request, res: Response) => {
    await this.service.deleteItemForUser(getShoppingUserId(req), req.params.id);
    sendResponse({ res });
  });
}
