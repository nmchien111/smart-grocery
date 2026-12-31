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
    current: "/household/current",
    join: "/household/join",
    inviteCode: (id: string) => `/household/${encodeURIComponent(id)}/invite-code`,
    members: (id: string) => `/household/${encodeURIComponent(id)}/members`,
    leaveRequests: (id: string) => `/household/${encodeURIComponent(id)}/leave-requests`,
    myLeaveRequest: (id: string) => `/household/${encodeURIComponent(id)}/leave-requests/me`,
    leaveRequest: (id: string, requestId: string) =>
      `/household/${encodeURIComponent(id)}/leave-requests/${encodeURIComponent(requestId)}`,
    transferOwnership: (id: string) => `/household/${encodeURIComponent(id)}/transfer-ownership`,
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
    item: "/shopping-list-item",
    items: (listId: string) => `/shopping-list/${encodeURIComponent(listId)}/items`,
  },

  fridgeItem: {
    base: "/fridge-item",
    consume: "/fridge-item/:id/consume",
    consumeById: (id: string) => `/fridge-item/${encodeURIComponent(id)}/consume`,
    wasteById: (id: string) => `/fridge-item/${encodeURIComponent(id)}/waste`,
  },

  inventoryTransaction: {
    base: "/inventory-transaction",
  },

  recipe: {
    base: "/recipe",
    aiDrafts: "/recipe/ai-drafts",
    images: "/recipe/images",
  },

  dietaryProfile: {
    base: "/dietary-profile",
    mine: "/dietary-profile/me",
    onboarding: "/dietary-profile/me/onboarding",
    members: "/dietary-profile/members",
    aiConsent: "/dietary-profile/me/ai-consent",
    consentedMembers: "/dietary-profile/consented-members", // nếu BE có endpoint liệt kê thành viên đã opt-in
    geminiConsent: "/dietary-profile/me/gemini-consent",
    geminiConsentedMembers: "/dietary-profile/gemini-consented-members",
  },

  mealPlan: {
    base: "/meal-plan",
    week: "/meal-plan/week",
    items: "/meal-plan/items",
    itemById: (itemId: string) => `/meal-plan/items/${encodeURIComponent(itemId)}`,
    requirements: "/meal-plan/requirements",
    requirementsShoppingList: "/meal-plan/requirements/shopping-list",
    aiSuggest: "/meal-plan/ai-suggest",
    aiConfirm: "/meal-plan/ai-confirm",
  },

  report: {
    base: "/report",
    overview: "/report/overview",
    inventory: "/report/inventory",
    spending: "/report/spending",
  },

  ai: {
    suggestRecipes: "/ai/suggest-recipes",
  },
};
