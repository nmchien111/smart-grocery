import { ContainerModule } from "inversify";
import { DietaryProfileController } from "./dietaryProfile.controller";
import { DietaryProfileService } from "./dietaryProfile.service";
import { DietaryProfileRepository } from "./dietaryProfile.repository";
import { DIETARY_PROFILE_TYPES } from "./dietaryProfile.types";
import { DietaryProfileRouter } from "./dietaryProfile.route";

const dietaryProfileModule = new ContainerModule((bind) => {
  bind<DietaryProfileController>(DIETARY_PROFILE_TYPES.DietaryProfileController).to(DietaryProfileController);
  bind<DietaryProfileService>(DIETARY_PROFILE_TYPES.DietaryProfileService).to(DietaryProfileService);
  bind<DietaryProfileRepository>(DIETARY_PROFILE_TYPES.DietaryProfileRepository).to(DietaryProfileRepository);
  bind<DietaryProfileRouter>(DIETARY_PROFILE_TYPES.DietaryProfileRouter).to(DietaryProfileRouter);
});

export { dietaryProfileModule };
