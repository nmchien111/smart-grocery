import { injectable, inject } from "inversify";
import { NextFunction, Request, Response } from "express";
import { RecipeService } from "./recipe.service";
import { BaseController } from "@/shared/base/BaseController";
import { RECIPE_TYPES } from "./recipe.types";
import { Recipe } from "@/database/models/Recipe";
import { File } from "@/database/models/File";
import { FileCategoryEnum } from "@/shared/constants/enum";



@injectable()
export class RecipeController extends BaseController<Recipe> {
  protected service: RecipeService;
  constructor(@inject(RECIPE_TYPES.RecipeService) service: RecipeService) {
    super();
    this.service = service;
  }


}
