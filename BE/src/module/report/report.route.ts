import { Router } from "express";
import { inject, injectable } from "inversify";
import { permissionMiddleware } from "@/shared/middleware/permission.middleware";
import { zodValidate } from "@/shared/middleware/validation.middleware";
import { ReportController } from "./report.controller";
import { REPORT_TYPES } from "./report.types";
import { ReportQuerySchema } from "./report.validator";

@injectable()
export class ReportRouter {
  private readonly router = Router();

  constructor(@inject(REPORT_TYPES.ReportController) controller: ReportController) {
    this.router.use((_req, res, next) => {
      res.set("Cache-Control", "no-store");
      next();
    });
    this.router.use(permissionMiddleware("report", "read"));
    this.router.get("/overview", zodValidate(ReportQuerySchema, "query"), controller.getOverview);
    this.router.get("/inventory", zodValidate(ReportQuerySchema, "query"), controller.getInventory);
    this.router.get("/spending", zodValidate(ReportQuerySchema, "query"), controller.getSpending);
  }

  getRouter(): Router {
    return this.router;
  }
}
