export const HOST_URL = import.meta.env.VITE_BASE_HOST_URL;
export const BASE_URL = import.meta.env.VITE_BASE_HOST_URL + "v1";
export const FE_BASE_URL = import.meta.env.VITE_BASE_FRONTEND_URL;
export const TOOL_URL = import.meta.env.VITE_BASE_TOOL_URL || "https://tool.itomosoft.com/";
export const apiGetIpAddress = "https://api.ipify.org?format=json";
export const VAPID_PUBLIC_KEY =
  import.meta.env.VITE_VAPID_PUBLIC_KEY ||
  "BJIAa5ccQvr8S0XRPeNYt0uBGSlcF9vV3VsKH9Cq39PZXG0IQcDnFQyLAVaUsc9k7usxBwzuQMt6DV8MkUX7UOw";

export const apiEndpoint = {
  // uploads
  upload: "/uploads",

  files: {
    base: "/file",
    setMain: "/file/:id/set-main",
  },

  dashboard: {
    base: "/dashboard",
    today: "/dashboard/today",
    sales: "/dashboard/sales",
    production: "/dashboard/production",
    inventory: "/dashboard/inventory",
  },

  household: {
    base: "/household",
  },

  store: {
    base: "/store",
    first: "/store/first",
  },

  area: {
    base: "/area",
  },

  table: {
    base: "/table",
  },

  // settings
  settings: {
    base: "/settings",
    format: "/settings/format",
  },

  // code
  code: "/code",

  excel: {
    export: "/excel/export",
    import: "/excel/import",
    stream: "/excel/import/progress/:jobId/stream",
    template: "/excel/template/:entityType",
    validate: "/excel/validate",
  },

  attribute: {
    base: "/attribute",
  },

  passportAuth: {
    google: "/passport-auth/google",
    facebook: "/passport-auth/facebook",
    yahoo: "/passport-auth/yahoo",
    twitter: "/passport-auth/twitter",
  },

  // auth
  auth: {
    register: "/auth/register",
    login: "/auth/login",
    logout: "/auth/logout",
    info: "/auth/me",
    updateInfo: "/auth/update-info",
    forgotPassword: "/auth/forgot-password",
    changePassword: "/auth/change-password",
    verifyOtp: "/auth/verify-otp",
    resendOtp: "/auth/resend-otp",
    resetPassword: "/auth/reset-password",

    notification: {
      base: "/auth/notifications",
      all: "/auth/notifications/all",
    },

    setting: "/auth/settings",
  },

  // TODO: Quỹ
  fund: {
    base: "/fund",
    incomeExpense: "/fund/:fundId/income-expense",
    transfer: "/fund/:fundId/fund-transfer",
    advance: "/fund/:fundId/advance",
  },
  // TODO: Giao dịch quỹ
  incomeExpense: {
    base: "/income-expense",
  },
  // TODO: Tồn quỹ
  fundBalance: {
    report: "/fund-balance/report",
    transaction: "/fund-balance/transaction",
    adjustment: "/fund-balance/adjustment",
    transfer: "/fund-balance/transfer",
  },

  // TODO: Mặt hàng
  item: {
    base: "/item",
    variant: "/item-variant",
  },

  // TODO: Nhóm lựa chọn
  modifierGroup: {
    base: "/modifier-group",
    option: "/modifier-option",
  },

  // TODO: Thực đơn
  menu: {
    base: "/menu",
    line: "/menu-line",
  },

  // TODO: Công thức
  recipeItem: {
    base: "/recipe-item",
  },

  // TODO: Nguyên liệu
  ingredient: {
    base: "/ingredient",
  },

  purchase: {
    base: "/purchase",
  },

  // TODO: Khách hàng
  customer: {
    base: "/customer",
    subType: "/customer/:partnerId/sub-type",
    customerContact: "/customer/:partnerId/contact",
  },

  // TODO: Nhà cung cấp
  supplier: {
    base: "/supplier",
    subType: "/supplier/:partnerId/sub-type",
    supplierContact: "/supplier/:partnerId/contact",
  },

  // TODO: Nhân sự
  user: {
    base: "/user",
  },

  // TODO: Nhập hàng
  order: {
    base: "/order",
    line: "/order/:orderId/line",
  },

  // TODO: Chuyển kho
  storeTransfer: {
    base: "/store-transfer",
    line: "/store-transfer/:transferId/line",
  },

  // TODO: Công nợ
  debt: {
    report: "/partner-debt/report",
    transaction: "/partner-debt/transaction",
    adjustment: "/partner-debt/adjustment",
    offset: "/partner-debt/offset",
  },

  // TODO: Thuế VAT
  vat: {
    transaction: "/vat-debt/report",
    adjustment: "/vat-debt/adjustment",
  },

  // TODO: Phân quyền
  role: {
    base: "/role",
  },

  shoppingList: {
    base: "/shopping-list",
  },
  fridgeItem: {
    base: "/fridge-item",
  },
  recipe: {
    base: "/recipe",
  },
  mealPlan: {
    base: "/meal-plan",
  },
  report: {
    base: "/report",
    summary: "/report/summary",
  },
  ai: {
    suggestRecipes: "/ai/suggest-recipes",
  },
};
