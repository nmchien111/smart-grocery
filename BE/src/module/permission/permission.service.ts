import { injectable, inject } from "inversify";
import { BaseService, IFindOptions } from "@/shared/base/BaseService";
import { PermissionStructure, Role } from "@/database/models/Role";
import { PermissionRepository } from "./permission.repository";
import { PERMISSION_TYPES } from "./permission.types";
import { Request } from "express";

@injectable()
export class PermissionService extends BaseService<Role> {
  protected repository: PermissionRepository;
  protected uniqueFields: (keyof Role)[] = ["name"];
  protected searchableFields = ["name"];

  constructor(
    @inject(PERMISSION_TYPES.PermissionRepository)
    repository: PermissionRepository,
  ) {
    super();
    this.repository = repository;
  }

  protected async attachMoreDataToEntities(
    entities: Role[],
    options: IFindOptions<Role>,
    req?: Request,
  ): Promise<void> {
    for (const item of entities) {
      const permissionCount = this.countPermissions(item.permissions);
      (item as any).permissionCount = permissionCount;
    }
  }

  countPermissions(permissions: PermissionStructure): number {
    if (!permissions) return 0;

    return Object.values(permissions).reduce((total, actions) => {
      return total + (actions?.length || 0);
    }, 0);
  }
}
