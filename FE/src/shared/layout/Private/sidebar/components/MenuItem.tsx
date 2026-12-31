import { MenuProps } from "antd";
import { Link } from "react-router-dom";
import { privateRoutesName } from "@/shared/constants/routerName";
import { useGlobalData } from "@/shared/hooks/useGlobalData";
import { useLanguage } from "@/shared/contexts/LanguageContext";
import { checkAnyModule, checkModule, checkPermission } from "@/shared/utils/permission.util";
import { ArchiveBoxIcon, Bars3Icon, ChartBarIcon } from "@heroicons/react/24/outline";
import { Icon } from "@iconify/react";

type MenuItem = Required<MenuProps>["items"][number];

export function extractPathsFromRouteObject(obj: any): string[] {
  const paths: string[] = [];

  const traverse = (node: any) => {
    if (typeof node === "string") {
      paths.push(node);
    } else if (typeof node === "object" && node !== null) {
      Object.values(node).forEach(traverse);
    }
  };

  traverse(obj);
  return paths;
}

export const isActivePath = (paths: string | string[]): boolean => {
  const currentPath = window.location.pathname;

  if (paths === privateRoutesName.dashboard) {
    return currentPath === privateRoutesName.dashboard;
  }

  // Nếu paths là mảng, kiểm tra tất cả các đường link trong mảng
  if (Array.isArray(paths)) {
    if (paths.includes(privateRoutesName.dashboard)) {
      return paths.includes(currentPath);
    }
    return paths.some((path) => currentPath.startsWith(path));
  }
  // Nếu paths chỉ là một chuỗi, kiểm tra trực tiếp
  return currentPath.includes(paths);
};

// Sidebar menu
export const SideBarMenuItems = (): MenuItem[] => {
  const { permissions } = useGlobalData();
  const { t } = useLanguage();
  const menuItems = [
    {
      key: privateRoutesName.dashboard,
      icon: <ChartBarIcon />,
      label: <Link to={privateRoutesName.dashboard}>{t("nav.report")}</Link>,
    },

    checkModule(permissions, "household") && {
      key: privateRoutesName.household,
      icon: <Icon icon="solar:users-group-rounded-linear" />,
      label: <Link to={privateRoutesName.household}>{t("nav.family")}</Link>,
    },

    checkAnyModule(permissions, ["user", "role", "category", "ingredient"]) && {
      key: "categories",
      icon: <Bars3Icon />,
      label: <span>{t("nav.categories")}</span>,
      children: [
        checkModule(permissions, "user") && {
          key: privateRoutesName.categories.user,
          label: <Link to={privateRoutesName.categories.user}>{t("nav.users")}</Link>,
        },
        checkModule(permissions, "role") && {
          key: privateRoutesName.categories.permission,
          label: <Link to={privateRoutesName.categories.permission}>{t("nav.permissions")}</Link>,
        },
        checkModule(permissions, "category") && {
          key: privateRoutesName.inventories.recipe,
          label: <Link to={privateRoutesName.inventories.recipe}>{t("nav.recipes")}</Link>,
        },
        checkModule(permissions, "ingredient") && {
          key: privateRoutesName.inventories.ingredient,
          label: <Link to={privateRoutesName.inventories.ingredient}>{t("nav.ingredients")}</Link>,
        },
      ],
    },
  ].filter(Boolean) as MenuItem[];

  return menuItems;
};

export const sideBarMenuItem = () => {
  return SideBarMenuItems();
};

export const useAdminMenuItems = (): MenuItem[] => {
  const { permissions } = useGlobalData();
  const { t } = useLanguage();
  const entries = [
    { path: privateRoutesName.dashboard, label: t("nav.overview"), icon: "solar:widget-linear" },
    { path: privateRoutesName.categories.user, label: t("nav.users"), icon: "solar:users-group-rounded-linear", module: "user" as const },
    { path: privateRoutesName.categories.permission, label: t("nav.permissions"), icon: "solar:shield-user-linear", module: "role" as const },
    { path: privateRoutesName.inventories.ingredient, label: t("nav.ingredients"), icon: "solar:leaf-linear", module: "ingredient" as const },
    { path: privateRoutesName.inventories.recipe, label: t("nav.adminRecipes"), icon: "solar:notebook-linear", module: "recipe" as const },
  ];

  return [
    {
      key: "admin",
      type: "group",
      label: t("nav.management"),
      children: entries
        .filter((entry) => !entry.module || checkModule(permissions, entry.module))
        .map((entry) => ({
          key: entry.path,
          icon: <Icon icon={entry.icon} />,
          label: <Link to={entry.path}>{entry.label}</Link>,
        })),
    },
  ];
};
