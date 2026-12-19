import { BaseRepository } from "@/shared/base/BaseRepository";
import { Role } from "@/database/models/Role";
import { PermissionRelations, PermissionSelectFull } from "./permission.select";

export class PermissionRepository extends BaseRepository<Role> {
  protected entityClass = Role;
  protected selectedFields = PermissionSelectFull;
  protected relations = PermissionRelations;
}
