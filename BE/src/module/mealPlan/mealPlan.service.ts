import { injectable, inject } from "inversify";
import { Request } from "express";
import { BaseService } from "@/shared/base/BaseService";
import { MealPlanRepository } from "./mealPlan.repository";
import { MealPlan } from "@/database/models/MealPlan";
import { DeepPartial, EntityManager } from "typeorm";
import { AuthUtils } from "@/shared/utils/auth.utils";
import { MEAL_PLAN_TYPES } from "./mealPlan.types";
import { BadRequestError, ForbiddenError } from "@/shared/types/errors";
import { ErrorsMessages } from "@/shared/constants/errors";
import { isSystemAdmin } from "@/shared/middleware/permission.middleware";

@injectable()
export class MealPlanService extends BaseService<MealPlan> {
  protected repository: MealPlanRepository;
  protected uniqueFields: (keyof MealPlan)[] = [

  ];
  protected searchableFields = ["name", "code", "phone", "email"];

  constructor(
    @inject(MEAL_PLAN_TYPES.MealPlanRepository)
    repository: MealPlanRepository,
  ) {
    super();
    this.repository = repository;
  }


}
