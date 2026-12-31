import React, { useEffect } from "react";
import { Link } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { Icon } from "@iconify/react";
import { getData } from "@/shared/api/apiClient";
import { apiEndpoint } from "@/shared/constants/apiEndpoint";
import type { Module } from "@/shared/constants/permission";
import { privateRoutesName } from "@/shared/constants/routerName";
import { useGlobalData } from "@/shared/hooks/useGlobalData";
import { checkPermission } from "@/shared/utils/permission.util";

type Section = {
  module: Module;
  api: string;
  path: string;
  label: string;
  icon: string;
  statNote?: string;
  linkNote?: string;
};

const SECTIONS: Section[] = [
  {
    module: "user", api: apiEndpoint.user.base, path: privateRoutesName.categories.user,
    label: "Người dùng", icon: "solar:users-group-rounded-linear",
    statNote: "Tài khoản trong hệ thống", linkNote: "Quản lý tài khoản",
  },
  {
    module: "role", api: apiEndpoint.role.base, path: privateRoutesName.categories.permission,
    label: "Phân quyền hệ thống", icon: "solar:shield-user-linear",
    linkNote: "Vai trò và quyền truy cập",
  },
  {
    module: "ingredient", api: apiEndpoint.ingredient.base, path: privateRoutesName.inventories.ingredient,
    label: "Nguyên liệu", icon: "solar:leaf-linear",
    statNote: "Trong danh mục", linkNote: "Cập nhật danh mục dùng chung",
  },
  {
    module: "recipe", api: apiEndpoint.recipe.base, path: privateRoutesName.inventories.recipe,
    label: "Công thức", icon: "solar:notebook-linear",
    statNote: "Trong thư viện", linkNote: "Quản lý thư viện món ăn",
  },
  {
    module: "household", api: apiEndpoint.household.base, path: privateRoutesName.household,
    label: "Hộ gia đình", icon: "solar:home-2-linear",
    statNote: "Đã đăng ký",
  },
];

const card = "rounded-xl border border-solid border-slate-200 bg-panel dark:border-slate-700";
const iconBadge =
  "flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-emerald-50 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300";

const StatCard: React.FC<{ section: Section }> = ({ section }) => {
  const { data, isLoading } = useQuery({
    queryKey: ["admin-overview", section.module],
    queryFn: () => getData(section.api, { page: 1, size: 1 }),
  });

  return (
    <Link to={section.path} className={`${card} block p-4 !text-inherit hover:border-emerald-500`}>
      <span className={iconBadge}>
        <Icon icon={section.icon} width={18} />
      </span>
      <div className="mt-3 text-2xl font-bold">
        {isLoading ? "…" : (data?.pagination?.totalRecords ?? "--")}
      </div>
      <div className="font-semibold">{section.label}</div>
      <div className="text-xs text-secondary">{section.statNote}</div>
    </Link>
  );
};

export const AdminOverviewPage: React.FC = () => {
  const { permissions, handleSetCustomTitle } = useGlobalData();
  const sections = SECTIONS.filter((section) => checkPermission(permissions, section.module, "read"));
  const ingredientSection = sections.find((section) => section.module === "ingredient");

  useEffect(() => {
    handleSetCustomTitle("Tổng quan hệ thống");
    return () => {
      handleSetCustomTitle(null);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div className="mx-auto max-w-6xl space-y-4 p-4 lg:p-6">
      <section className="flex flex-wrap items-center justify-between gap-4 rounded-xl bg-green-700 px-5 py-4 text-white">
        <div>
          <div className="text-xs uppercase tracking-wide text-white/80">Không gian quản trị</div>
          <h2 className="m-0 text-xl font-bold text-white">Xin chào, quản trị viên!</h2>
          <div className="text-sm text-white/80">Theo dõi và chăm sóc cộng đồng Smart Grocery.</div>
        </div>
        {ingredientSection && (
          <Link
            to={ingredientSection.path}
            className="flex items-center gap-2 rounded-lg bg-white px-4 py-2 font-semibold !text-green-700"
          >
            Xem nguyên liệu
            <Icon icon="solar:arrow-right-linear" />
          </Link>
        )}
      </section>

      <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
        {sections.filter((section) => section.statNote).map((section) => (
          <StatCard key={section.module} section={section} />
        ))}
      </div>

      <section className="space-y-3">
        <h3 className="m-0 text-base font-semibold">Truy cập nhanh</h3>
        <div className="grid gap-3 lg:grid-cols-2">
          {sections.filter((section) => section.linkNote).map((section) => (
            <Link
              key={section.module}
              to={section.path}
              className={`${card} flex items-center gap-3 p-3 !text-inherit hover:border-emerald-500`}
            >
              <span className={iconBadge}>
                <Icon icon={section.icon} width={18} />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block font-semibold">{section.label}</span>
                <span className="block text-xs text-secondary">{section.linkNote}</span>
              </span>
              <Icon icon="solar:alt-arrow-right-linear" />
            </Link>
          ))}
        </div>
      </section>
    </div>
  );
};
