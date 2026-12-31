import { InventoryWasteReasonEnum } from "@/shared/constants/enum";

export const REPORT_TYPES = {
  ReportController: Symbol.for("ReportController"),
  ReportService: Symbol.for("ReportService"),
  ReportRepository: Symbol.for("ReportRepository"),
  ReportRouter: Symbol.for("ReportRouter"),
};
