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
    this.router.get("/", zodValidate(PermissionQuerySchema, "query"), this.permissionController.getAllWithPagination);

    this.router.post("/", zodValidate(CreatePermissionSchema, "body"), this.permissionController.create);

    this.router.get("/:id", zodValidate(PermissionParamsSchema, "params"), this.permissionController.getById);
    this.router.put(
      "/:id",
      zodValidate(PermissionParamsSchema, "params"),
      zodValidate(UpdatePermissionSchema, "body"),
      this.permissionController.update,
    );

    this.router.delete("/:id", zodValidate(PermissionParamsSchema, "params"), this.permissionController.delete);
  }

  public getRouter(): Router {
    return this.router;
  }
}
