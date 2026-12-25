import { Router } from "express";
import { inject, injectable } from "inversify";
import { permissionMiddleware } from "@/shared/middleware/permission.middleware";
import { ReportController } from "./report.controller";
import { REPORT_TYPES } from "./report.types";

@injectable()
export class ReportRouter {
  private router: Router;

  constructor(
    @inject(REPORT_TYPES.ReportController)
    private readonly controller: ReportController,
  ) {
    this.router = Router();
    this.initRoutes();
  }

  private initRoutes(): void {
    this.router.get(
      "/summary",
      permissionMiddleware("report", "read"),
      this.controller.getSummary,
    );
  }

  public getRouter(): Router {
    return this.router;
  }
}
