export enum AttributeTypeEnum {
  SERVICE = "service", //dịch vụ
  PRODUCT_CATEGORY = "product_category", // loại sản phẩm
  COATING = "coating", // lớp phủ
  CUSTOMER_GROUP = "customer_group", // nhom khách hàng
  SUPPLIER_GROUP = "supplier_group", // nhom nha cung cap
  UNIT = "unit", // đơn vị tính
  MATERIAL_CATEGORY = "material_category", // loại nguyên vật liệu
  EMPLOYEE_POSITION = "employee_position", // chuc vu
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

export enum HouseholdLeaveRequestStatusEnum {
  PENDING = "PENDING",
  APPROVED = "APPROVED",
  REJECTED = "REJECTED",
}

export enum GenderEnum {
  MALE = "MALE",
  FEMALE = "FEMALE",
  OTHER = "OTHER",
}

export enum FileTypeEnum {
  IMAGE = "image",
  VIDEO = "video",
  DOCUMENT = "document",
  AUDIO = "audio",
  OTHER = "other",
}

export enum FileCategoryEnum {
  AVATAR = "avatar",
  RECEIPT = "receipt",
  ATTACHMENT = "attachment",
  DOCUMENT = "document",
  LOGO = "logo",
  IMAGE = "image",
  VIDEO = "video",
  ALBUM = "album",
  MEDIA = "media",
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

export enum FileStatusEnum {
  PENDING = "pending",
  ACTIVE = "active",
  ARCHIVED = "archived",
}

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

export enum HouseholdMemberRoleEnum {
  OWNER = "OWNER",
  MEMBER = "MEMBER",
}

export enum HouseholdStatusEnum {
  ACTIVE = "ACTIVE",
  ARCHIVED = "ARCHIVED",
}

export enum HouseholdLeaveRequestStatusEnum {
  PENDING = "PENDING",
  APPROVED = "APPROVED",
  REJECTED = "REJECTED",
}

export enum DietTypeEnum {
  NORMAL = "NORMAL",
  VEGETARIAN = "VEGETARIAN",
  VEGAN = "VEGAN",
  LOW_CARB = "LOW_CARB",
  KETO = "KETO",
  HIGH_PROTEIN = "HIGH_PROTEIN",
}

// =========================================================
// 2. DANH MỤC CHUẨN HÓA & CÔNG THỨC
// =========================================================
export enum CategoryTypeEnum {
  FOOD = "FOOD", // Loại thực phẩm (rau củ, thịt cá, đồ khô...)
  STORAGE_ZONE = "STORAGE_ZONE", // Khu vực bảo quản
}

export enum RecipeStatusEnum {
  DRAFT = "DRAFT",
  APPROVED = "APPROVED",
}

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
  PURCHASE_IN = "PURCHASE_IN", // Nhập lô sau mua sắm
  COOK_OUT = "COOK_OUT", // Xuất kho FEFO khi nấu món
  EXPIRE_WASTE = "EXPIRE_WASTE", // Ghi nhận lãng phí do hết hạn/hủy
  MANUAL_ADJUST = "MANUAL_ADJUST", // Điều chỉnh kiểm kê / hoàn tác
}

export enum ExpiryAlertLevelEnum {
  NORMAL = "NORMAL",
  EXPIRING_SOON = "EXPIRING_SOON", // Trong ngưỡng <= 3 ngày
  EXPIRED = "EXPIRED",
  NO_EXPIRY = "NO_EXPIRY",
}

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

export enum ShoppingListStatusEnum {
  OPEN = "OPEN",
  COMPLETED = "COMPLETED",
}

export enum MealPlanStatusEnum {
  DRAFT = "DRAFT",
  ACTIVE = "ACTIVE",
  ARCHIVED = "ARCHIVED",
}

export enum MealSlotEnum {
  BREAKFAST = "BREAKFAST",
  LUNCH = "LUNCH",
  DINNER = "DINNER",
  SNACK = "SNACK",
}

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
