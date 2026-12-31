import { injectable, inject } from "inversify";
import { NextFunction, Request, Response } from "express";
import { IngredientService } from "./ingredient.service";
import { BaseController } from "@/shared/base/BaseController";
import { INGREDIENT_TYPES } from "./ingredient.types";
import { Ingredient } from "@/database/models/Ingredient";
import { File } from "@/database/models/File";
import { FileCategoryEnum } from "@/shared/constants/enum";



@injectable()
export class IngredientController extends BaseController<Ingredient> {
  protected service: IngredientService;
  constructor(@inject(INGREDIENT_TYPES.IngredientService) service: IngredientService) {
    super();
    this.service = service;
  }


}
