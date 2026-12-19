import { ContainerModule } from "inversify";
import { PERMISSION_TYPES } from "./permission.types";
import { PermissionController } from "./permission.controller";
import { PermissionService } from "./permission.service";
import { PermissionRepository } from "./permission.repository";
import { PermissionRouter } from "./permission.route";

const permissionModule = new ContainerModule((bind) => {
  bind<PermissionController>(PERMISSION_TYPES.PermissionController).to(PermissionController);
  bind<PermissionService>(PERMISSION_TYPES.PermissionService).to(PermissionService);
  bind<PermissionRepository>(PERMISSION_TYPES.PermissionRepository).to(PermissionRepository);
  bind<PermissionRouter>(PERMISSION_TYPES.PermissionRouter).to(PermissionRouter);
});

export { permissionModule };
