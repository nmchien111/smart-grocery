import { MenuProps } from "antd";
import { Link } from "react-router-dom";
import { privateRoutesName } from "@/shared/constants/routerName";
import { useGlobalData } from "@/shared/hooks/useGlobalData";
import { useLanguage } from "@/shared/contexts/LanguageContext";
import { checkAnyModule, checkModule } from "@/shared/utils/permission.util";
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
  const { language } = useLanguage();
  const tr = (vi: string, en: string) => (language === "en" ? en : vi);
  const menuItems = [
    {
      key: privateRoutesName.dashboard,
      icon: <ChartBarIcon />,
      label: <Link to={privateRoutesName.dashboard}>{tr("Tổng quan", "Dashboard")}</Link>,
    },

    checkAnyModule(permissions, ["item", "modifierGroup", "menu"]) && {
      key: "products",
      icon: <Icon icon="boxicons:food-menu" width="24" height="24" />,
      label: <span>{tr("Mặt hàng", "Products")}</span>,
      children: [
        checkModule(permissions, "item") && {
          key: privateRoutesName.products.item,
          label: <Link to={privateRoutesName.products.item}>{tr("Danh sách mặt hàng", "Product List")}</Link>,
        },
        checkModule(permissions, "modifierGroup") && {
          key: privateRoutesName.products.modifierGroup,
          label: <Link to={privateRoutesName.products.modifierGroup}>{tr("Nhóm lựa chọn", "Modifier Groups")}</Link>,
        },
        checkModule(permissions, "menu") && {
          key: privateRoutesName.products.menu,
          label: <Link to={privateRoutesName.products.menu}>{tr("Thực đơn", "Menu")}</Link>,
        },
      ],
    },

    checkAnyModule(permissions, [
      "ingredient",
      "fridgeItem"
    ]) && {
      key: "inventories",
      icon: <ArchiveBoxIcon />,
      label: <span>{tr("Tủ lạnh", "Fridge")}</span>,
      children: [
        checkModule(permissions, "ingredient") && {
          key: privateRoutesName.inventories.ingredient,
          label: <Link to={privateRoutesName.inventories.ingredient}>{tr("Nguyên liệu", "Ingredients")}</Link>,
        },
        checkModule(permissions, "fridgeItem") && {
          key: privateRoutesName.inventories.fridgeItem,
          label: <Link to={privateRoutesName.inventories.fridgeItem}>{tr("Tồn kho", "Fridge Items")}</Link>,
        },
      ],
    },

    checkAnyModule(permissions, ["store", "area", "customer", "user", "role"]) && {
      key: "categories",
      icon: <Bars3Icon />,
      label: <span>{tr("Danh mục", "Categories")}</span>,
      children: [
        checkModule(permissions, "store") && {
          key: privateRoutesName.categories.store,
          label: <Link to={privateRoutesName.categories.store}>{tr("Cửa hàng", "Stores")}</Link>,
        },
        checkModule(permissions, "area") && {
          key: privateRoutesName.categories.area.page,
          label: <Link to={privateRoutesName.categories.area.page}>{tr("Khu vực", "Areas")}</Link>,
        },
        checkModule(permissions, "user") && {
          key: privateRoutesName.categories.user,
          label: <Link to={privateRoutesName.categories.user}>{tr("Nhân sự", "Users")}</Link>,
        },
        checkModule(permissions, "role") && {
          key: privateRoutesName.categories.permission,
          label: <Link to={privateRoutesName.categories.permission}>{tr("Phân quyền hệ thống", "Roles & Permissions")}</Link>,
        },
      ],
    },
  ].filter(Boolean) as MenuItem[];

  return menuItems;
};

export const sideBarMenuItem = () => {
  return SideBarMenuItems();
};
