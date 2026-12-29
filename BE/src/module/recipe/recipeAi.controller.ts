import { inject, injectable } from "inversify";
import { Request, Response } from "express";
import { asyncHandler, sendResponse } from "@/shared/utils/controller.utils";
import { RECIPE_TYPES } from "./recipe.types";
import { RecipeAiService } from "./recipeAi.service";

@injectable()
export class RecipeAiController {
  constructor(@inject(RECIPE_TYPES.RecipeAiService) private service: RecipeAiService) {}

  generate = asyncHandler(async (req: Request, res: Response) => {
    sendResponse({ res, data: await this.service.generate(req.body) });
  });
}
