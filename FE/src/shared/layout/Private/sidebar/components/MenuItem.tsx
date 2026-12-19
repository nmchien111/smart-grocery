import { MenuProps } from "antd";
import { Link } from "react-router-dom";
import { privateRoutesName } from "@/shared/constants/routerName";
import { useGlobalData } from "@/shared/hooks/useGlobalData";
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
  const menuItems = [
    {
      key: privateRoutesName.dashboard,
      icon: <ChartBarIcon />,
      label: <Link to={privateRoutesName.dashboard}>Tổng quan</Link>,
    },

    checkAnyModule(permissions, ["item", "modifierGroup", "menu"]) && {
      key: "products",
      icon: <Icon icon="boxicons:food-menu" width="24" height="24" />,
      label: <span>Mặt hàng</span>,
      children: [
        checkModule(permissions, "item") && {
          key: privateRoutesName.products.item,
          label: <Link to={privateRoutesName.products.item}>Danh sách mặt hàng</Link>,
        },
        checkModule(permissions, "modifierGroup") && {
          key: privateRoutesName.products.modifierGroup,
          label: <Link to={privateRoutesName.products.modifierGroup}>Nhóm lựa chọn</Link>,
        },
        checkModule(permissions, "menu") && {
          key: privateRoutesName.products.menu,
          label: <Link to={privateRoutesName.products.menu}>Thực đơn</Link>,
        },
      ],
    },

    checkAnyModule(permissions, [
      "ingredient",
      "purchase",
      "inventoryAdjustment",
      "storeTransfer",
    ]) && {
      key: "inventories",
      icon: <ArchiveBoxIcon />,
      label: <span>Quản lý kho</span>,
      children: [
        checkModule(permissions, "ingredient") && {
          key: privateRoutesName.inventories.ingredient,
          label: <Link to={privateRoutesName.inventories.ingredient}>Nguyên liệu</Link>,
        },
        checkModule(permissions, "purchase") && {
          key: privateRoutesName.inventories.purchase,
          label: <Link to={privateRoutesName.inventories.purchase}>Nhập hàng</Link>,
        },
        checkModule(permissions, "inventoryAdjustment") && {
          key: privateRoutesName.inventories.adjustment,
          label: <Link to={privateRoutesName.inventories.adjustment}>Kiểm kho</Link>,
        },
        checkModule(permissions, "storeTransfer") && {
          key: privateRoutesName.inventories.transfer,
          label: <Link to={privateRoutesName.inventories.transfer}>Chuyển kho</Link>,
        },
      ],
    },

    checkAnyModule(permissions, ["store", "area", "customer", "user", "role"]) && {
      key: "categories",
      icon: <Bars3Icon />,
      label: <span>Danh mục</span>,
      children: [
        checkModule(permissions, "store") && {
          key: privateRoutesName.categories.store,
          label: <Link to={privateRoutesName.categories.store}>Cửa hàng</Link>,
        },
        checkModule(permissions, "area") && {
          key: privateRoutesName.categories.area.page,
          label: <Link to={privateRoutesName.categories.area.page}>Khu vực</Link>,
        },
        checkModule(permissions, "user") && {
          key: privateRoutesName.categories.user,
          label: <Link to={privateRoutesName.categories.user}>Nhân sự</Link>,
        },
        checkModule(permissions, "role") && {
          key: privateRoutesName.categories.permission,
          label: <Link to={privateRoutesName.categories.permission}>Phân quyền hệ thống</Link>,
        },
      ],
    },
  ].filter(Boolean) as MenuItem[];

  return menuItems;
};

export const sideBarMenuItem = () => {
  return SideBarMenuItems();
};
