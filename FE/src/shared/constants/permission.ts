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

  "shoppingList",
  "mealPlan",

  "ingredient",
  "inventoryReport",
  "inventoryTransaction",
  "fridgeItem",

  // ===== Core entities / danh mục =====
  "user",
  "store",
  "role",
  "household",
  "recipe",

  "area",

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
export const ReadOnlyModules: Module[] = ["report", "inventoryReport"];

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
  shoppingList: "Danh sách mua sắm",
  fridgeItem: "Đồ trong tủ lạnh",

  recipe: "Công thức nấu ăn",
  mealPlan: "Thực đơn",

  // Inventory
  ingredient: "Nguyên liệu",
  inventoryReport: "Xu hướng tiêu thụ",
  inventoryTransaction: "Biến động tiêu thụ",

  area: "Danh sách khu vực",
  store: "Danh sách cửa hàng",
  household: "Danh sách hộ gia đình",

  // Core / config
  user: "Danh sách người dùng",
  role: "Phân quyền",

  // Master data
  category: "Danh mục",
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

/**
 * =========================
 * UI GROUPING
 * =========================
 */
export const role: {
  title: string;
  modules: Module[];
}[] = [
  {
    title: "Trang chủ",
    modules: ["report", "inventoryReport"],
  },
  {
    title: "Mua sắm",
    modules: ["shoppingList", "mealPlan"],
  },

  {
    title: "Tủ lạnh",
    modules: ["inventoryTransaction", "fridgeItem"],
  },
  {
    title: "Danh mục",
    modules: ["category", "user", "ingredient", "recipe"],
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
