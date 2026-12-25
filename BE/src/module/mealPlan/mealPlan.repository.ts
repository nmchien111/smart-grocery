import {
  BaseRepository,
  IFindPaginationOptions,
} from "@/shared/base/BaseRepository";
import { MealPlan } from "@/database/models/MealPlan";
import { MealPlanSelectFull, MealPlanRelations } from "./mealPlan.select";
import { SelectQueryBuilder } from "typeorm";

export class MealPlanRepository extends BaseRepository<MealPlan> {
  protected entityClass = MealPlan;
  protected selectedFields = MealPlanSelectFull;
  protected relations = MealPlanRelations;


}
