import { ContainerModule } from "inversify";
import { AiController } from "./ai.controller";
import { AiRouter } from "./ai.route";
import { AiService } from "./ai.service";
import { AI_TYPES } from "./ai.types";
import { MealPlanAiClient } from "./mealPlanAi.client";
import { MealPlanAiService } from "./mealPlanAi.service";
import { MealPlanAiController } from "./mealPlanAi.controller";
import { MealPlanAiRouter } from "./mealPlanAi.route";

export const aiModule = new ContainerModule((bind) => {
  bind<AiService>(AI_TYPES.AiService).to(AiService);
  bind<AiController>(AI_TYPES.AiController).to(AiController);
  bind<AiRouter>(AI_TYPES.AiRouter).to(AiRouter);
  bind<MealPlanAiClient>(AI_TYPES.MealPlanAiClient).to(MealPlanAiClient);
  bind<MealPlanAiService>(AI_TYPES.MealPlanAiService).to(MealPlanAiService);
  bind<MealPlanAiController>(AI_TYPES.MealPlanAiController).to(MealPlanAiController);
  bind<MealPlanAiRouter>(AI_TYPES.MealPlanAiRouter).to(MealPlanAiRouter);
});
