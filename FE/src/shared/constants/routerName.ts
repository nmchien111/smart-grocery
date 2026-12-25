export const publicRoutesName = {
  register: "/register",
  login: "/login",
  errorNetwork: "/error-network",
  error404: "/error-404",
  forgotPassword: "/forgot-password",
  confirmOtp: "/confirm-otp",
  confirmPassword: "/confirm-password",
  confirmEmail: "/confirm-email",
  newPassword: "/new-password",
  blank: "/blank-page",

  // invite
  confirmInviteSuccess: "/accept-invitation-success",
  confirmInviteFailed: "/accept-invitation-failed",
  auth: "auth",
  refreshToken: "auth/refresh-token",
};

export const privateRoutesName = {
  // TODO: New
  dashboard: "/",

  // TODO: Product
  products: {
    item: "/products/items",
    modifierGroup: "/products/modifier-groups",
    menu: "/products/menus",
  },

  // TODO: Inventory
  inventories: {
    ingredient: "/inventories/ingredients",
    fridgeItem: "/inventories/fridge-items",
    shoppingList: "/inventories/shopping-lists",
    recipe: "/inventories/recipes",
    mealPlan: "/inventories/meal-plans",
    purchase: "/inventories/purchases",
    adjustment: "/inventories/adjustments",
    transfer: "/inventories/transfers",
    report: "/inventories/report",
  },

  // TODO: Category
  categories: {
    store: "/categories/stores",

    area: {
      page: "/categories/areas",
      add: "/categories/areas/add",
      update: "/categories/areas/:id/update",
    },

    user: "/categories/users",
    permission: "/categories/permission",
    setting: "/categories/settings",
  },

  // TODO: Profile
  profile: "/profile",

  // TODO: Setting
  setting: "/setting",

  household: "/household",
};

export interface RouteTitleMap {
  [key: string]: {
    path: string;
    title: string;
    subtitle: string;
    titleEn?: string;
    subtitleEn?: string;
  };
}

export const routeTitleMap: RouteTitleMap = {
  register: {
    path: publicRoutesName.register,
    title: "Đăng ký",
    subtitle: "Vui lòng đăng ký để tiếp tục",
  },
  login: {
    path: publicRoutesName.login,
    title: "Đăng nhập",
    subtitle: "Vui lòng đăng nhập để tiếp tục",
  },

  profile: {
    path: privateRoutesName.profile,
    title: "Thông tin cá nhân",
    subtitle: "Thông tin tài khoản của bạn",
  },

  setting: {
    path: privateRoutesName.setting,
    title: "Cài đặt",
    subtitle: "Tùy chỉnh cài đặt hiển thị của bạn",
  },

  overview: {
    path: privateRoutesName.dashboard,
    title: "Tổng quan",
    subtitle: "Tổng quan về hoạt động kinh doanh của bạn",
  },

  item: {
    path: privateRoutesName.products.item,
    title: "Danh sách mặt hàng",
    subtitle: "Quản lý thông tin sản phẩm",
  },
  modifierGroup: {
    path: privateRoutesName.products.modifierGroup,
    title: "Nhóm lựa chọn",
    subtitle: "Quản lý nhóm lựa chọn cho mặt hàng",
  },
  menu: {
    path: privateRoutesName.products.menu,
    title: "Thực đơn",
    subtitle: "Quản lý thực đơn và các mặt hàng trong thực đơn",
  },

  ingredient: {
    path: privateRoutesName.inventories.ingredient,
    title: "Nguyên liệu",
    subtitle: "Quản lý thông tin nguyên liệu",
  },
  purchase: {
    path: privateRoutesName.inventories.purchase,
    title: "Nhập hàng",
    subtitle: "Quản lý phiếu nhập nguyên liệu",
  },
  adjustment: {
    path: privateRoutesName.inventories.adjustment,
    title: "Kiểm kho",
    subtitle: "Quản lý phiếu kiểm kho/điều chỉnh tồn kho",
  },
  transfer: {
    path: privateRoutesName.inventories.transfer,
    title: "Chuyển kho",
    subtitle: "Quản lý phiếu chuyển kho nguyên liệu giữa các cửa hàng",
  },
  report: {
    path: privateRoutesName.inventories.report,
    title: "Báo cáo tồn kho",
    subtitle: "Xem báo cáo tồn kho nguyên liệu theo thời gian",
  },

  store: {
    path: privateRoutesName.categories.store,
    title: "Cửa hàng",
    subtitle: "Quản lý thông tin cửa hàng",
  },

  area: {
    path: privateRoutesName.categories.area.page,
    title: "Khu vực",
    subtitle: "Quản lý thông tin khu vực",
  },
  addArea: {
    path: privateRoutesName.categories.area.add,
    title: "Thêm khu vực",
    subtitle: "Thêm mới khu vực cho cửa hàng",
  },
  updateArea: {
    path: privateRoutesName.categories.area.update,
    title: "Cập nhật khu vực",
    subtitle: "Cập nhật thông tin khu vực",
  },

  user: {
    path: privateRoutesName.categories.user,
    title: "Nhân sự",
    subtitle: "Quản lý thông tin nhân sự",
  },
  permission: {
    path: privateRoutesName.categories.permission,
    title: "Phân quyền",
    subtitle: "Quản lý phân quyền hệ thống",
    titleEn: "Roles & Permissions",
    subtitleEn: "Manage system roles and permissions",
  },
  household: {
    path: privateRoutesName.household,
    title: "Hộ gia đình",
    subtitle: "Quản lý thông tin hộ gia đình",
  },
};
