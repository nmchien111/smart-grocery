import { ContainerModule } from "inversify";
import { HouseholdController } from "./household.controller";
import { HouseholdService } from "./household.service";
import { HouseholdRepository } from "./household.repository";
import { HOUSEHOLD_TYPES } from "./household.types";
import { HouseholdRouter } from "./household.route";

const householdModule = new ContainerModule((bind) => {
  bind<HouseholdController>(HOUSEHOLD_TYPES.HouseholdController).to(
    HouseholdController,
  );
  bind<HouseholdService>(HOUSEHOLD_TYPES.HouseholdService).to(HouseholdService);
  bind<HouseholdRepository>(HOUSEHOLD_TYPES.HouseholdRepository).to(
    HouseholdRepository,
  );
  bind<HouseholdRouter>(HOUSEHOLD_TYPES.HouseholdRouter).to(HouseholdRouter);
});

export { householdModule };
