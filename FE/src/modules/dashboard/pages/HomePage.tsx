import React from "react";
import { Spin } from "antd";
import { ReportPage } from "@/modules/report/Page";
import { useGlobalData } from "@/shared/hooks/useGlobalData";
import { isSystemAdmin } from "@/shared/utils/permission.util";
import { AdminOverviewPage } from "./AdminOverviewPage";

export const HomePage: React.FC = () => {
  const { info } = useGlobalData();
  if (!info) return <Spin className="!block py-10" />;
  return isSystemAdmin(info) ? <AdminOverviewPage /> : <ReportPage />;
};
