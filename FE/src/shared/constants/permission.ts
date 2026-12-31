import { RoleTypeEnum } from "./enum";

/**
 * =========================
 * MODULE DEFINITIONS
 * =========================
 */
export const MODULES = [
  // ===== Reports (read-only) =====
  "ai",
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
  "item",
  "modifierGroup",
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
export const ReadOnlyModules: Module[] = ["report", "inventoryReport", "ai"];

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
  item: "Mặt hàng",
  modifierGroup: "Nhóm lựa chọn",
  role: "Phân quyền",

  // Master data
  category: "Danh mục",
  ai: "AI",
};

export const moduleMapEn: Record<Module, string> = {
  report: "Overview Report",
  fundReport: "Fund Balance Report",
  shoppingList: "Shopping Lists",
  mealPlan: "Meal Plans",
  recipe: "Recipes",
  ingredient: "Ingredients",
  fridgeItem: "Fridge Inventory",
  inventoryReport: "Inventory Report",
  inventoryTransaction: "Inventory Transactions",
  area: "Areas",
  store: "Stores",
  household: "Households",
  user: "Users",
  item: "Products",
  modifierGroup: "Modifier Groups",
  role: "Roles & Permissions",
  category: "Categories",
  ai: "AI",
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
    modules: ["report", "inventoryReport"],
  },
  {
    title: "Mua sắm",
    titleEn: "Shopping",
    modules: ["shoppingList", "mealPlan"],
  },

  {
    title: "Tủ lạnh",
    titleEn: "Refrigerator",
    modules: ["inventoryTransaction", "fridgeItem"],
  },
  {
    title: "Danh mục",
    titleEn: "Categories",
    modules: ["category", "user", "ingredient", "recipe", "ai"],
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
