import { ContainerModule } from "inversify";
import { MealPlanController } from "./mealPlan.controller";
import { MealPlanService } from "./mealPlan.service";
import { MealPlanRepository } from "./mealPlan.repository";
import { MEAL_PLAN_TYPES } from "./mealPlan.types";
import { MealPlanRouter } from "./mealPlan.route";

const mealPlanModule = new ContainerModule((bind) => {
  bind<MealPlanController>(MEAL_PLAN_TYPES.MealPlanController).to(MealPlanController);
  bind<MealPlanService>(MEAL_PLAN_TYPES.MealPlanService).to(MealPlanService);
  bind<MealPlanRepository>(MEAL_PLAN_TYPES.MealPlanRepository).to(MealPlanRepository);
  bind<MealPlanRouter>(MEAL_PLAN_TYPES.MealPlanRouter).to(MealPlanRouter);
});

export { mealPlanModule };
