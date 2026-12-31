export const PROJECT_NAME = import.meta.env.VITE_PROJECT_NAME || "Smart Grocery";
export const DEFAULT_ERROR = "Đã xảy ra lỗi không xác định, vui lòng thử lại sau.";

export enum TimeFormat {
  TwelveHour = "12",
  TwentyFourHour = "24",
}

export enum DateFormat {
  DayMonthYear = "DD/MM/YYYY",
  YearMonthDay = "YYYY/MM/DD",
}

export enum FormatValueNumber {
  NoDecimal = 0,
  OneDecimal = 1,
  TwoDecimals = 2,
}

export enum SortOrderEnum {
  ASC = "ASC",
  DESC = "DESC",
}

export enum GenderEnum {
  MALE = "MALE",
  FEMALE = "FEMALE",
  OTHER = "OTHER",
}
export const genderMap: Record<GenderEnum, string> = {
  [GenderEnum.MALE]: "Nam",
  [GenderEnum.FEMALE]: "Nữ",
  [GenderEnum.OTHER]: "Khác",
};

export enum FileEntityEnum {
  AUTH = "auth",
  USER = "user",
  NOTIFICATION = "notification",
  ROLE = "role",
  ITEM = "item",
  CUSTOMER = "customer",
  ATTRIBUTE = "attribute",
  ORDER = "order",
  WAREHOUSE = "warehouse",
  STORE = "store",
}

export enum FileCategoryEnum {
  AVATAR = "avatar",
  LOGO = "logo",
  BANNER = "banner",
  ALBUM = "album",
  TRANSACTION = "transaction",
  DOCUMENT = "document",
  OTHER = "other",
  IMAGE = "image",
  DRAWING = "drawing",
}

export enum AttributeTypeEnum {
  SERVICE = "service", // Loại dịch vụ (AA, AB, ...)
  COATING = "coating", // Lớp phủ (EEE, EEE1, EEE2, ...)
  PRODUCT_CATEGORY = "product_category", // Loại sản phẩm (dao tiện, dao phay, ...)
  UNIT = "unit", // Đơn vị tính (cái, bộ, kg, ...)
  MATERIAL_CATEGORY = "material_category", // Loại nguyên vật liệu (thép, hợp kim, ...)

  CUSTOMER_GROUP = "customer_group",
  SUPPLIER_GROUP = "supplier_group",
  SHIPPER_GROUP = "shipper_group",
  EMPLOYEE_POSITION = "employee_position",

  INCOME_CATEGORY = "income_category",
  EXPENSE_CATEGORY = "expense_category",
}

export enum RoleTypeEnum {
  SYSTEM = "system",
  USER = "user",
}
export const roleTypeMap: Record<RoleTypeEnum, string> = {
  [RoleTypeEnum.SYSTEM]: "Hệ thống",
  [RoleTypeEnum.USER]: "Người dùng",
};
export const roleTypeMapEn: Record<RoleTypeEnum, string> = {
  [RoleTypeEnum.SYSTEM]: "System",
  [RoleTypeEnum.USER]: "Users",
};

export const attributeTypeMap: Record<AttributeTypeEnum, string> = {
  [AttributeTypeEnum.SERVICE]: "Loại dịch vụ",
  [AttributeTypeEnum.COATING]: "Lớp phủ",
  [AttributeTypeEnum.PRODUCT_CATEGORY]: "Loại sản phẩm",
  [AttributeTypeEnum.UNIT]: "Đơn vị tính",
  [AttributeTypeEnum.MATERIAL_CATEGORY]: "Loại nguyên vật liệu",

  [AttributeTypeEnum.CUSTOMER_GROUP]: "Nhóm khách hàng",
  [AttributeTypeEnum.SUPPLIER_GROUP]: "Nhóm nhà cung cấp",
  [AttributeTypeEnum.SHIPPER_GROUP]: "Nhóm đơn vị vận chuyển",
  [AttributeTypeEnum.EMPLOYEE_POSITION]: "Vị trí công việc",

  [AttributeTypeEnum.INCOME_CATEGORY]: "Hạng mục thu",
  [AttributeTypeEnum.EXPENSE_CATEGORY]: "Hạng mục chi",
};

export enum ExcelEntityType {
  PRODUCT = "product",
  PARTNER = "partner",
  EMPLOYEE = "employee",
  CUSTOMER = "customer",
  SALE_ORDER = "sale_order",
}

export enum ImportErrorHandling {
  STOP_ON_ERROR = "stop_on_error", // Dừng lại khi có lỗi
  SKIP_ERROR = "skip_error", // Bỏ qua dòng lỗi
}

export enum ImportDuplicateHandling {
  STOP = "stop", // Dừng lại báo trùng
  SKIP = "skip", // Bỏ qua dòng trùng
  UPDATE = "update", // Cập nhật thông tin mới
}

export enum FileTypeEnum {
  PDF = "PDF",
  DOC = "DOC",
  EXCEL = "EXCEL",
}

export enum ManagerDataTypeEnum {
  STRING = "STRING",
  NUMBER = "NUMBER",
  DATE = "DATE",
}

// TODO: Notification
export enum NotificationTypeEnum {
  INFO = "INFO",
  WARNING = "WARNING",
  ALERT = "ALERT",
}

export enum NotificationActionTypeEnum {
  VIEW = "VIEW",
  DISMISS = "DISMISS",
}

export enum DiscountTypeEnum {
  PERCENT = "percent",
  AMOUNT = "amount",
}

export enum NotificationTypeEnum {
  SYSTEM = "system",
  HOUSEHOLD = "household",
  EXPIRY_WARNING = "expiry_warning", // Nhắc hạn dùng (trước 3 ngày)
  SHOPPING_LIST = "shopping_list",
  MEAL_PLAN = "meal_plan",
}
export enum ActionTypeEnum {
  CREATE = "CREATE",
  UPDATE = "UPDATE",
  DELETE = "DELETE",
  SYNC_FRIDGE = "SYNC_FRIDGE",
  CONSUME_FEFO = "CONSUME_FEFO",
  MARK_WASTE = "MARK_WASTE",
  APPROVE = "APPROVE",
  REJECT = "REJECT",
  DAILY_WARNING = "DAILY_WARNING",
}

export enum FileTypeEnum {
  IMAGE = "image",
  VIDEO = "video",
  DOCUMENT = "document",
  AUDIO = "audio",
  OTHER = "other",
}

export enum EntityTypeEnum {
  AUTH = "auth",
  USER = "user",
  HOUSEHOLD = "household",
  CATEGORY = "category",
  UNIT = "unit",
  INGREDIENT = "ingredient",
  RECIPE = "recipe",
  FRIDGE_ITEM = "fridge_item",
  INVENTORY_TRANSACTION = "inventory_transaction",
  SHOPPING_LIST = "shopping_list",
  MEAL_PLAN = "meal_plan",
  RECEIPT = "receipt",
  AI_LOG = "ai_log",
  NOTIFICATION = "notification",
}

export const entityTypeMap: Record<EntityTypeEnum, string> = {
  [EntityTypeEnum.AUTH]: "Xác thực",
  [EntityTypeEnum.USER]: "Người dùng",
  [EntityTypeEnum.HOUSEHOLD]: "Hộ gia đình",
  [EntityTypeEnum.CATEGORY]: "Danh mục",
  [EntityTypeEnum.UNIT]: "Đơn vị",
  [EntityTypeEnum.INGREDIENT]: "Nguyên liệu",
  [EntityTypeEnum.RECIPE]: "Công thức",
  [EntityTypeEnum.FRIDGE_ITEM]: "Mặt hàng tủ lạnh",
  [EntityTypeEnum.INVENTORY_TRANSACTION]: "Giao dịch tồn kho",
  [EntityTypeEnum.SHOPPING_LIST]: "Danh sách mua sắm",
  [EntityTypeEnum.MEAL_PLAN]: "Kế hoạch bữa ăn",
  [EntityTypeEnum.RECEIPT]: "Hóa đơn",
  [EntityTypeEnum.AI_LOG]: "Nhật ký AI",
  [EntityTypeEnum.NOTIFICATION]: "Thông báo",
};

export enum FileStatusEnum {
  PENDING = "pending",
  ACTIVE = "active",
  ARCHIVED = "archived",
}

export const fileStatusMap: Record<FileStatusEnum, string> = {
  [FileStatusEnum.PENDING]: "Đang chờ",
  [FileStatusEnum.ACTIVE]: "Hoạt động",
  [FileStatusEnum.ARCHIVED]: "Đã lưu trữ",
};

// =========================================================
// 1. TÀI KHOẢN & HỘ GIA ĐÌNH
// =========================================================
export enum SystemRoleEnum {
  USER = "USER",
  ADMIN = "ADMIN",
}

export enum UserStatusEnum {
  ACTIVE = "ACTIVE",
  LOCKED = "LOCKED",
  PENDING = "PENDING",
}

export const userStatusMap: Record<UserStatusEnum, string> = {
  [UserStatusEnum.ACTIVE]: "Hoạt động",
  [UserStatusEnum.LOCKED]: "Bị khóa",
  [UserStatusEnum.PENDING]: "Chờ duyệt",
};

export enum HouseholdMemberRoleEnum {
  OWNER = "OWNER",
  MEMBER = "MEMBER",
}

export const householdMemberRoleMap: Record<HouseholdMemberRoleEnum, string> = {
  [HouseholdMemberRoleEnum.OWNER]: "Chủ hộ",
  [HouseholdMemberRoleEnum.MEMBER]: "Thành viên",
};

export enum HouseholdStatusEnum {
  ACTIVE = "ACTIVE",
  ARCHIVED = "ARCHIVED",
}

export const householdStatusMap: Record<HouseholdStatusEnum, string> = {
  [HouseholdStatusEnum.ACTIVE]: "Hoạt động",
  [HouseholdStatusEnum.ARCHIVED]: "Đã lưu trữ",
};

export enum HouseholdLeaveRequestStatusEnum {
  PENDING = "PENDING",
  APPROVED = "APPROVED",
  REJECTED = "REJECTED",
}

export const householdLeaveRequestStatusMap: Record<HouseholdLeaveRequestStatusEnum, string> = {
  [HouseholdLeaveRequestStatusEnum.PENDING]: "Chờ duyệt",
  [HouseholdLeaveRequestStatusEnum.APPROVED]: "Đã duyệt",
  [HouseholdLeaveRequestStatusEnum.REJECTED]: "Từ chối",
};

export enum ActivityLevelEnum {
  SEDENTARY = "SEDENTARY",
  LIGHT = "LIGHT",
  MODERATE = "MODERATE",
  ACTIVE = "ACTIVE",
  VERY_ACTIVE = "VERY_ACTIVE",
}

export enum DietTypeEnum {
  NORMAL = "NORMAL",
  VEGETARIAN = "VEGETARIAN",
  VEGAN = "VEGAN",
  LOW_CARB = "LOW_CARB",
  KETO = "KETO",
  HIGH_PROTEIN = "HIGH_PROTEIN",
}

export const dietTypeMap: Record<DietTypeEnum, string> = {
  [DietTypeEnum.NORMAL]: "Bình thường",
  [DietTypeEnum.VEGETARIAN]: "Chay",
  [DietTypeEnum.VEGAN]: "Thuần chay",
  [DietTypeEnum.LOW_CARB]: "Ít tinh bột",
  [DietTypeEnum.KETO]: "Keto",
  [DietTypeEnum.HIGH_PROTEIN]: "Giàu protein",
};

// =========================================================
// 2. DANH MỤC CHUẨN HÓA & CÔNG THỨC
// =========================================================
export enum CategoryTypeEnum {
  FOOD = "FOOD", // Loại thực phẩm (rau củ, thịt cá, đồ khô...)
  STORAGE_ZONE = "STORAGE_ZONE", // Khu vực bảo quản
}

export const categoryTypeMap: Record<CategoryTypeEnum, string> = {
  [CategoryTypeEnum.FOOD]: "Thực phẩm",
  [CategoryTypeEnum.STORAGE_ZONE]: "Khu vực bảo quản",
};

export enum RecipeStatusEnum {
  DRAFT = "DRAFT",
  APPROVED = "APPROVED",
}

export const recipeStatusMap: Record<RecipeStatusEnum, string> = {
  [RecipeStatusEnum.DRAFT]: "Nháp",
  [RecipeStatusEnum.APPROVED]: "Đã duyệt",
};

// =========================================================
// 3. KHO TỦ LẠNH, FEFO & SỔ CÁI TỒN KHO
// =========================================================
export enum StorageLocationEnum {
  FRIDGE = "FRIDGE", // Ngăn mát
  FREEZER = "FREEZER", // Ngăn đông
  PANTRY = "PANTRY", // Đồ khô / kệ bếp
}

export enum FridgeItemStatusEnum {
  AVAILABLE = "AVAILABLE", // Đang còn lô để dùng
  CONSUMED = "CONSUMED", // Đã dùng hết qua nấu ăn
  EXPIRED = "EXPIRED", // Đã hết hạn
  DISCARDED = "DISCARDED", // Đã hủy / bỏ đi
}

export enum InventoryTransactionTypeEnum {
  PURCHASE_IN = "purchase_in", // Nhập lô sau mua sắm
  COOK_OUT = "cook_out", // Dùng thực phẩm từ lô
  WASTE = "waste", // Ghi nhận lãng phí
  MANUAL_ADJUST = "manual_adjust", // Điều chỉnh kiểm kê / hoàn tác
}

export enum InventoryTransactionRefTypeEnum {
  SHOPPING_LIST = "shoppingList",
  ADJUSTMENT = "adjustment",
  COOK = "cook",
  WASTE = "waste",
}

export enum InventoryWasteReasonEnum {
  EXPIRED = "expired",
  SPOILED = "spoiled",
  SPILLED = "spilled",
  OTHER = "other",
}

export const inventoryTransactionTypeMap: Record<InventoryTransactionTypeEnum, string> = {
  [InventoryTransactionTypeEnum.PURCHASE_IN]: "Nhập đồ",
  [InventoryTransactionTypeEnum.COOK_OUT]: "Dùng thực phẩm",
  [InventoryTransactionTypeEnum.WASTE]: "Ghi nhận lãng phí",
  [InventoryTransactionTypeEnum.MANUAL_ADJUST]: "Điều chỉnh",
};

export enum ExpiryAlertLevelEnum {
  NORMAL = "NORMAL",
  EXPIRING_SOON = "EXPIRING_SOON", // Trong ngưỡng <= 3 ngày
  EXPIRED = "EXPIRED",
  NO_EXPIRY = "NO_EXPIRY",
}

export const expiryAlertLevelMap: Record<ExpiryAlertLevelEnum, string> = {
  [ExpiryAlertLevelEnum.NORMAL]: "Bình thường",
  [ExpiryAlertLevelEnum.EXPIRING_SOON]: "Sắp hết hạn",
  [ExpiryAlertLevelEnum.EXPIRED]: "Đã hết hạn",
  [ExpiryAlertLevelEnum.NO_EXPIRY]: "Không có hạn",
};

export enum NotificationChannelEnum {
  IN_APP = "IN_APP",
  PUSH = "PUSH",
  EMAIL = "EMAIL",
}

export enum NotificationStatusEnum {
  PENDING = "PENDING",
  SENT = "SENT",
  FAILED = "FAILED",
  SKIPPED = "SKIPPED",
}

// =========================================================
// 4. DANH SÁCH MUA SẮM & KẾ HOẠCH BỮA ĂN
// =========================================================
export enum PlanningPeriodEnum {
  DAILY = "DAILY",
  WEEKLY = "WEEKLY",
}

export const planningPeriodMap: Record<PlanningPeriodEnum, string> = {
  [PlanningPeriodEnum.DAILY]: "Hàng ngày",
  [PlanningPeriodEnum.WEEKLY]: "Hàng tuần",
};

export enum ShoppingListStatusEnum {
  OPEN = "open",
  PARTIAL = "partial",
  COMPLETED = "completed",
}

export const shoppingListStatusMap: Record<ShoppingListStatusEnum, string> = {
  [ShoppingListStatusEnum.OPEN]: "Mở",
  [ShoppingListStatusEnum.PARTIAL]: "Chưa hoàn thành",
  [ShoppingListStatusEnum.COMPLETED]: "Hoàn thành",
};

export enum MealPlanStatusEnum {
  DRAFT = "draft",
  ACTIVE = "active",
  ARCHIVED = "archived",
}

export const mealPlanStatusMap: Record<MealPlanStatusEnum, string> = {
  [MealPlanStatusEnum.DRAFT]: "Bản nháp",
  [MealPlanStatusEnum.ACTIVE]: "Đang hoạt động",
  [MealPlanStatusEnum.ARCHIVED]: "Đã lưu trữ",
};

export enum MealSlotEnum {
  BREAKFAST = "breakfast",
  LUNCH = "lunch",
  DINNER = "dinner",
  SNACK = "snack",
}

export const mealSlotMap: Record<MealSlotEnum, string> = {
  [MealSlotEnum.BREAKFAST]: "Bữa sáng",
  [MealSlotEnum.LUNCH]: "Bữa trưa",
  [MealSlotEnum.DINNER]: "Bữa tối",
  [MealSlotEnum.SNACK]: "Bữa phụ",
};

// =========================================================
// 5. AI, HÓA ĐƠN (BONUS) & AUDIT / FILE
// =========================================================
export enum AiContextTypeEnum {
  RECIPE_SUGGEST = "RECIPE_SUGGEST",
  MEAL_PLAN = "MEAL_PLAN",
  OCR_RECEIPT = "OCR_RECEIPT",
}

export enum ReceiptStatusEnum {
  PENDING_REVIEW = "PENDING_REVIEW",
  CONFIRMED = "CONFIRMED",
  REJECTED = "REJECTED",
}
