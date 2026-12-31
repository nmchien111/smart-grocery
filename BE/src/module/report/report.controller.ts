import { Request, Response } from "express";
import { inject, injectable } from "inversify";
import { getShoppingUserId } from "@/module/shoppingList/shoppingList.access";
import { asyncHandler, sendResponse } from "@/shared/utils/controller.utils";
import { ReportService } from "./report.service";
import { REPORT_TYPES } from "./report.types";
import { ReportQuerySchema } from "./report.validator";

@injectable()
export class ReportController {
  constructor(@inject(REPORT_TYPES.ReportService) private readonly service: ReportService) {}

  getOverview = asyncHandler(async (req: Request, res: Response) => {
    const data = await this.service.getOverview(getShoppingUserId(req), ReportQuerySchema.parse(req.query));
    sendResponse({ res, data });
  });

  getInventory = asyncHandler(async (req: Request, res: Response) => {
    const data = await this.service.getInventory(getShoppingUserId(req), ReportQuerySchema.parse(req.query));
    sendResponse({ res, data });
  });

  getSpending = asyncHandler(async (req: Request, res: Response) => {
    const data = await this.service.getSpending(getShoppingUserId(req), ReportQuerySchema.parse(req.query));
    sendResponse({ res, data });
  });
}
