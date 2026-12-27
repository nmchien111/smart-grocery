import { injectable, inject } from "inversify";
import { In, IsNull } from "typeorm";
import { BaseService, IFindOptions } from "@/shared/base/BaseService";
import { PermissionStructure, Role } from "@/database/models/Role";
import { User } from "@/database/models/User";
import DatabaseConfig from "@/config/database";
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
    if (!entities.length) return;

    const roleIds = Array.from(
      new Set(entities.map((item) => item.id).filter(Boolean)),
    );

    const userCountMap = new Map<string, number>();
    if (roleIds.length > 0) {
      const em =
        (
          this.repository as {
            getEntityManager?: () => typeof DatabaseConfig.manager;
          }
        ).getEntityManager?.() ?? DatabaseConfig.manager;

      const rows = await em
        .getRepository(User)
        .createQueryBuilder("user")
        .select("user.roleId", "roleId")
        .addSelect("COUNT(*)", "total")
        .where("user.roleId IN (:...roleIds)", { roleIds })
        .andWhere("user.deletedAt IS NULL")
        .groupBy("user.roleId")
        .getRawMany<{ roleId: string; total: string }>();

      for (const row of rows) {
        if (row.roleId) {
          userCountMap.set(row.roleId, Number(row.total) || 0);
        }
      }
    }

    for (const item of entities) {
      const permissionCount = this.countPermissions(item.permissions);
      (item as any).permissionCount = permissionCount;
      item.userCount = userCountMap.get(item.id) ?? 0;
    }
  }

  countPermissions(permissions: PermissionStructure): number {
    if (!permissions) return 0;

    return Object.values(permissions).reduce((total, actions) => {
      return total + (actions?.length || 0);
    }, 0);
  }
}
