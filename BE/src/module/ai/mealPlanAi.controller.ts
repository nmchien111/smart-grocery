import { inject, injectable } from "inversify";
import { Request, Response } from "express";
import { getShoppingUserId } from "@/module/shoppingList/shoppingList.access";
import { asyncHandler, sendResponse } from "@/shared/utils/controller.utils";
import { AI_TYPES } from "./ai.types";
import { MealPlanAiService } from "./mealPlanAi.service";

@injectable()
export class MealPlanAiController {
  constructor(@inject(AI_TYPES.MealPlanAiService) private service: MealPlanAiService) {}

  suggest = asyncHandler(async (req: Request, res: Response) => {
    sendResponse({ res, data: await this.service.suggest(getShoppingUserId(req), req.body) });
  });

  confirm = asyncHandler(async (req: Request, res: Response) => {
    sendResponse({ res, data: await this.service.confirm(getShoppingUserId(req), req.body), statusCode: 201 });
  });
}
