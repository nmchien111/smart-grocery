import { createBaseStore } from "@/shared/base/createBaseStore";
import {
  Report,
  ReportQuery,
  reportInventorySchema,
  reportOverviewSchema,
  reportSpendingSchema,
} from "./report.model";
import { apiEndpoint } from "@/shared/constants/apiEndpoint";
import { useQuery } from "@tanstack/react-query";
import apiInstance from "@/shared/api/apiInstance";
import type { ApiResponse } from "@/shared/interfaces/api";
import type { z } from "zod";

export const useReportStore = createBaseStore<Report, ReportQuery>({
  key: "reports",
  apiUrl: apiEndpoint.report.base,
  permissionModule: "report",
});

function useReport<T>(
  type: "overview" | "inventory" | "spending",
  schema: z.ZodType<T>,
  userId: string | undefined,
  householdId: string | undefined,
  enabled: boolean,
  range: [string, string] | null,
) {
  return useQuery({
    queryKey: ["report", type, userId, householdId, range?.[0], range?.[1]],
    enabled: Boolean(userId && householdId && enabled),
    gcTime: 0,
    refetchOnMount: "always",
    refetchOnWindowFocus: "always",
    retry: false,
    queryFn: async () => {
      const response = await apiInstance.get<ApiResponse<unknown>>(apiEndpoint.report[type], {
        params: range
          ? { fromDate: range[0], toDate: range[1] }
          : undefined,
      });
      if (!response.data.success) throw new Error("Không thể tải báo cáo");
      const result = schema.safeParse(response.data.data);
      if (!result.success) throw new Error("Dữ liệu báo cáo không đúng cấu trúc");
      return result.data;
    },
  });
}

export const useReportOverview = (
  userId: string | undefined,
  householdId: string | undefined,
  enabled: boolean,
  range: [string, string] | null,
) => useReport("overview", reportOverviewSchema, userId, householdId, enabled, range);
export const useReportInventory = (
  userId: string | undefined,
  householdId: string | undefined,
  enabled: boolean,
  range: [string, string] | null,
) => useReport("inventory", reportInventorySchema, userId, householdId, enabled, range);
export const useReportSpending = (
  userId: string | undefined,
  householdId: string | undefined,
  enabled: boolean,
  range: [string, string] | null,
) => useReport("spending", reportSpendingSchema, userId, householdId, enabled, range);
