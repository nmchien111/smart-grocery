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
  onboarding: "/onboarding",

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
    inventoryTransaction: "/inventories/inventory-transactions",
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
  dietaryProfile: "/profile/dietary",

  // TODO: Setting
  setting: "/setting",

  household: "/household",
  householdMembers: "/household/members",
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
    title: "Hồ sơ",
    subtitle: "Hồ sơ của bạn",
    titleEn: "Profile",
    subtitleEn: "Your profile",
  },

  dietaryProfile: {
    path: privateRoutesName.dietaryProfile,
    title: "Hồ sơ ăn uống",
    subtitle: "Chế độ ăn và sở thích ăn uống",
    titleEn: "Dietary profile",
    subtitleEn: "Diet and food preferences",
  },

  setting: {
    path: privateRoutesName.setting,
    title: "Cài đặt",
    subtitle: "Tùy chỉnh cài đặt hiển thị của bạn",
    titleEn: "Settings",
    subtitleEn: "Customize your display settings",
  },

  overview: {
    path: privateRoutesName.dashboard,
    title: "Báo cáo",
    subtitle: "Tổng quan về hoạt động của bạn",
    titleEn: "Reports",
    subtitleEn: "Overview of your activity",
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
    titleEn: "Ingredients",
    subtitleEn: "Manage ingredients",
  },
  fridgeItem: {
    path: privateRoutesName.inventories.fridgeItem,
    title: "Tủ lạnh",
    subtitle: "Quản lý thực phẩm trong tủ lạnh",
    titleEn: "Fridge",
    subtitleEn: "Manage food in your fridge",
  },
  shoppingList: {
    path: privateRoutesName.inventories.shoppingList,
    title: "Danh sách mua sắm",
    subtitle: "Quản lý danh sách mua sắm",
    titleEn: "Shopping lists",
    subtitleEn: "Manage shopping lists",
  },
  recipe: {
    path: privateRoutesName.inventories.recipe,
    title: "Công thức nấu ăn",
    subtitle: "Xem công thức nấu ăn",
    titleEn: "Recipes",
    subtitleEn: "View recipes",
  },
  mealPlan: {
    path: privateRoutesName.inventories.mealPlan,
    title: "Thực đơn",
    subtitle: "Lập kế hoạch bữa ăn",
    titleEn: "Meal Plans",
    subtitleEn: "Plan your meals",
  },
  inventoryTransaction: {
    path: privateRoutesName.inventories.inventoryTransaction,
    title: "Lịch sử tiêu thụ",
    subtitle: "Xem lịch sử nhập, sử dụng và lãng phí thực phẩm",
    titleEn: "Food history",
    subtitleEn: "View food purchases, consumption, and waste",
  },
  report: {
    path: privateRoutesName.inventories.report,
    title: "Báo cáo gia đình",
    subtitle: "Tổng quan thực phẩm và kế hoạch bữa ăn",
    titleEn: "Family report",
    subtitleEn: "Food and meal planning overview",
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
    title: "Người dùng",
    subtitle: "Quản lý tài khoản người dùng",
    titleEn: "Users",
    subtitleEn: "Manage user accounts",
  },
  permission: {
    path: privateRoutesName.categories.permission,
    title: "Phân quyền",
    subtitle: "Quản lý phân quyền hệ thống",
    titleEn: "Roles & Permissions",
    subtitleEn: "Manage system roles and permissions",
  },
  householdMembers: {
    path: privateRoutesName.householdMembers,
    title: "Thành viên",
    subtitle: "Thành viên trong gia đình",
    titleEn: "Members",
    subtitleEn: "Household members",
  },
  household: {
    path: privateRoutesName.household,
    title: "Hộ gia đình",
    subtitle: "Quản lý thông tin hộ gia đình",
    titleEn: "Family",
    subtitleEn: "Manage your household",
  },
};
