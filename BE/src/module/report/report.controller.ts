import { NextFunction, Request, Response } from "express";
import { inject, injectable } from "inversify";
import { ReportService } from "./report.service";
import { REPORT_TYPES } from "./report.types";

@injectable()
export class ReportController {
  constructor(
    @inject(REPORT_TYPES.ReportService)
    private readonly reportService: ReportService,
  ) {}

  getSummary = async (
    _req: Request,
    res: Response,
    next: NextFunction,
  ): Promise<void> => {
    try {
      const summary = await this.reportService.getSummary();
      res.status(200).json({
        success: true,
        data: summary,
      });
    } catch (error) {
      next(error);
    }
  };
}
