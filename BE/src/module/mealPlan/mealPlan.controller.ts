import { injectable, inject } from "inversify";
import { NextFunction, Request, Response } from "express";
import { MealPlanService } from "./mealPlan.service";
import { BaseController } from "@/shared/base/BaseController";
import { MEAL_PLAN_TYPES } from "./mealPlan.types";
import { MealPlan } from "@/database/models/MealPlan";
import { File } from "@/database/models/File";
import { FileCategoryEnum } from "@/shared/constants/enum";



@injectable()
export class MealPlanController extends BaseController<MealPlan> {
  protected service: MealPlanService;
  constructor(@inject(MEAL_PLAN_TYPES.MealPlanService) service: MealPlanService) {
    super();
    this.service = service;
  }


}
