import { RoleTypeEnum } from "./enum";

/**
 * =========================
 * MODULE DEFINITIONS
 * =========================
 */
export const MODULES = [
  // ===== Reports (read-only) =====
  "report",
  "fundReport",

  "order",

  "item", // Mặt hàng (Sản phẩm)
  "modifierGroup", // Nhóm lựa chọn
  "menu", // Thực đơn

  "ingredient",
  "fridgeItem",
  "purchase",
  "inventoryAdjustment",
  "storeTransfer",
  "inventoryReport",

  // ===== Core entities / danh mục =====
  "user",
  "store",
  "role",
  "household",

  "area",
  "customer",

  // ===== Fund & related =====
  "fund",
  "fundAdjustment",
  "fundTransfer",
  "incomeExpense",

  // ===== Attribute / Thuộc tính =====
  "category",
] as const;

export type Module = (typeof MODULES)[number];

/**
 * =========================
 * PERMISSIONS
 * =========================
 */
export const PERMISSIONS = ["create", "read", "update", "delete"] as const;
export type Permission = (typeof PERMISSIONS)[number];

export type PermissionStructure = {
  [key in Module]?: Permission[];
};

/**
 * Các module chỉ có quyền read theo từng context
 */
export const ReadOnlyModules: Module[] = ["report", "fundReport"];

/**
 * =========================
 * MODULE LABEL MAP
 * =========================
 */
export const moduleMap: Record<Module, string> = {
  // Reports
  report: "Báo cáo tổng quan",
  fundReport: "Báo cáo tồn quỹ",

  // Business
  order: "Đơn hàng",

  // Product
  item: "Mặt hàng",
  modifierGroup: "Nhóm lựa chọn",
  menu: "Thực đơn",

  // Inventory
  ingredient: "Nguyên liệu",
  fridgeItem: "Nguyên liệu đông lạnh",
  purchase: "Phiếu nhập hàng",
  inventoryAdjustment: "Điều chỉnh tồn kho",
  storeTransfer: "Chuyển kho",
  inventoryReport: "Báo cáo tồn kho",

  // Finance
  fund: "Danh sách quỹ",
  fundAdjustment: "Điều chỉnh quỹ",
  fundTransfer: "Chuyển quỹ",
  incomeExpense: "Thu chi",

  area: "Danh sách khu vực",
  store: "Danh sách cửa hàng",
  household: "Danh sách hộ gia đình",

  // Core / config
  user: "Danh sách nhân sự",
  role: "Phân quyền",

  // Master data
  customer: "Danh sách khách hàng",
  category: "Danh mục",
};

export const moduleMapEn: Record<Module, string> = {
  report: "Overview Report",
  fundReport: "Fund Balance Report",
  order: "Orders",
  item: "Products",
  modifierGroup: "Modifier Groups",
  menu: "Menus",
  ingredient: "Ingredients",
  fridgeItem: "Fridge Inventory",
  purchase: "Purchase Orders",
  inventoryAdjustment: "Inventory Adjustments",
  storeTransfer: "Stock Transfers",
  inventoryReport: "Inventory Report",
  fund: "Funds",
  fundAdjustment: "Fund Adjustments",
  fundTransfer: "Fund Transfers",
  incomeExpense: "Income & Expenses",
  area: "Areas",
  store: "Stores",
  household: "Households",
  user: "Users",
  role: "Roles & Permissions",
  customer: "Customers",
  category: "Categories",
};

/**
 * =========================
 * PERMISSION LABEL MAP
 * =========================
 */
export const permissionMap: Record<Permission, string> = {
  read: "Xem",
  create: "Thêm",
  update: "Sửa",
  delete: "Xoá",
};

export const permissionMapEn: Record<Permission, string> = {
  read: "View",
  create: "Create",
  update: "Edit",
  delete: "Delete",
};

/**
 * =========================
 * UI GROUPING
 * =========================
 */
export const role: {
  title: string;
  titleEn: string;
  modules: Module[];
}[] = [
    {
      title: "Báo cáo",
      titleEn: "Reports",
      modules: ["report", "fundReport"],
    },
    {
      title: "Kinh doanh",
      titleEn: "Business",
      modules: ["order"],
    },

    {
      title: "Sản phẩm",
      titleEn: "Products",
      modules: ["item", "modifierGroup", "menu"],
    },

    {
      title: "Tài chính",
      titleEn: "Finance",
      modules: ["fund", "fundAdjustment", "fundTransfer", "incomeExpense"],
    },
    {
      title: "Tủ lạnh",
      titleEn: "Refrigerator",
      modules: ["ingredient", "purchase", "inventoryAdjustment", "storeTransfer", "inventoryReport"],
    },
    {
      title: "Danh mục",
      titleEn: "Categories",
      modules: ["customer", "category", "user"],
    },
  ];

/**
 * =========================
 * PERMISSION HELPERS
 * =========================
 */
export function getPermissionOptions(
  module: Module,
): { value: Permission; label: string }[] | undefined {
  const readOnly = ReadOnlyModules.includes(module);
  const permissions: Permission[] = readOnly ? ["read"] : [...PERMISSIONS];

  return permissions.map((p) => ({
    value: p,
    label: permissionMap[p],
  }));
}
