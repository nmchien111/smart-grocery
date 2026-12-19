import { zodValidate } from "@/shared/middleware/validation.middleware";
import { Router } from "express";
import { inject, injectable } from "inversify";
import { PERMISSION_TYPES } from "./permission.types";
import { PermissionController } from "./permission.controller";
import {
  CreatePermissionSchema,
  PermissionParamsSchema,
  PermissionQuerySchema,
  UpdatePermissionSchema,
} from "./permission.validator";
import {
  authenticate,
  authorization,
} from "@/shared/middleware/auth.middleware";
import { permissionMiddleware, requireSystemAdmin } from "@/shared/middleware/permission.middleware";

@injectable()
export class PermissionRouter {
  private router: Router;

  constructor(
    @inject(PERMISSION_TYPES.PermissionController)
    private permissionController: PermissionController,
  ) {
    this.router = Router();
    this.initializeRoutes();
  }

  private initializeRoutes(): void {
    this.router.use(authenticate, authorization);

    this.router.get(
      "/",
      permissionMiddleware("role", "read"),
      zodValidate(PermissionQuerySchema, "query"),
      this.permissionController.getAllWithPagination,
    );

    this.router.post(
      "/",
      requireSystemAdmin,
      permissionMiddleware("role", "create"),
      zodValidate(CreatePermissionSchema, "body"),
      this.permissionController.create,
    );

    this.router.get(
      "/:id",
      permissionMiddleware("role", "read"),
      zodValidate(PermissionParamsSchema, "params"),
      this.permissionController.getById,
    );

    this.router.put(
      "/:id",
      requireSystemAdmin,
      permissionMiddleware("role", "update"),
      zodValidate(PermissionParamsSchema, "params"),
      zodValidate(UpdatePermissionSchema, "body"),
      this.permissionController.update,
    );

    this.router.delete(
      "/:id",
      requireSystemAdmin,
      permissionMiddleware("role", "delete"),
      zodValidate(PermissionParamsSchema, "params"),
      this.permissionController.delete,
    );
  }

  public getRouter(): Router {
    return this.router;
  }
}
