import { ContainerModule } from "inversify";
import { UnitController } from "./unit.controller";
import { UnitService } from "./unit.service";
import { UnitRepository } from "./unit.repository";
import { UNIT_TYPES } from "./unit.types";
import { UnitRouter } from "./unit.route";

const unitModule = new ContainerModule((bind) => {
  bind<UnitController>(UNIT_TYPES.UnitController).to(UnitController);
  bind<UnitService>(UNIT_TYPES.UnitService).to(UnitService);
  bind<UnitRepository>(UNIT_TYPES.UnitRepository).to(UnitRepository);
  bind<UnitRouter>(UNIT_TYPES.UnitRouter).to(UnitRouter);
});

export { unitModule };
