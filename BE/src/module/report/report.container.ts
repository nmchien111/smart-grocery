import { ContainerModule } from "inversify";
import { ReportController } from "./report.controller";
import { ReportRouter } from "./report.route";
import { ReportService } from "./report.service";
import { REPORT_TYPES } from "./report.types";
import { ReportRepository } from "./report.repository";

export const reportModule = new ContainerModule((bind) => {
  bind<ReportService>(REPORT_TYPES.ReportService).to(ReportService);
  bind<ReportRepository>(REPORT_TYPES.ReportRepository).to(ReportRepository);
  bind<ReportController>(REPORT_TYPES.ReportController).to(ReportController);
  bind<ReportRouter>(REPORT_TYPES.ReportRouter).to(ReportRouter);
});
