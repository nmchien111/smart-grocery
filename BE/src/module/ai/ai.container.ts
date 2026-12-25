import { ContainerModule } from "inversify";
import { AiController } from "./ai.controller";
import { AiRouter } from "./ai.route";
import { AiService } from "./ai.service";
import { AI_TYPES } from "./ai.types";

export const aiModule = new ContainerModule((bind) => {
  bind<AiService>(AI_TYPES.AiService).to(AiService);
  bind<AiController>(AI_TYPES.AiController).to(AiController);
  bind<AiRouter>(AI_TYPES.AiRouter).to(AiRouter);
});
