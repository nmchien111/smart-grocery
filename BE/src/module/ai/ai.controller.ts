import { Request, Response, NextFunction } from "express";
import { inject, injectable } from "inversify";
import { getShoppingUserId } from "@/module/shoppingList/shoppingList.access";
import { AiService } from "./ai.service";
import { AI_TYPES } from "./ai.types";

@injectable()
export class AiController {
  constructor(@inject(AI_TYPES.AiService) private readonly aiService: AiService) {}

  suggestRecipes = async (
    req: Request,
    res: Response,
    next: NextFunction,
  ): Promise<void> => {
    try {
      const userId = getShoppingUserId(req);
      const { maxResults, mealType } = req.body || {};
      const result = await this.aiService.suggestRecipes({
        userId,
        maxResults,
        mealType,
      });
      res.status(200).json({
        success: true,
        data: result,
      });
    } catch (error) {
      next(error);
    }
  };
}
