import { createBaseStore } from "@/shared/base/createBaseStore";
import { Report, ReportQuery } from "./report.model";
import { apiEndpoint } from "@/shared/constants/apiEndpoint";

export const useReportStore = createBaseStore<Report, ReportQuery>({
  key: "reports",
  apiUrl: apiEndpoint.report.base,
  permissionModule: "report",
});
