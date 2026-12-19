import { injectable, inject } from "inversify";
import { BaseController } from "@/shared/base/BaseController";
import { Role } from "@/database/models/Role";
import { PermissionService } from "./permission.service";
import { PERMISSION_TYPES } from "./permission.types";

@injectable()
export class PermissionController extends BaseController<Role> {
  protected service: PermissionService;
  constructor(
    @inject(PERMISSION_TYPES.PermissionService) service: PermissionService,
  ) {
    super();
    this.service = service;
  }
}
