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
  MALE = "male",
  FEMALE = "female",
  OTHER = "other",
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

export enum SkuCategoryEnum {
  DRI = "Mũi khoan (Drill) - DRI",
  ENM = "Mũi phay (End Mill) - ENM",
  REM = "Mũi doa (Reamer) - REM",

  SDR = "Mũi khoan bậc (Step Drill) - SDR",
  SEM = "Mũi phay bậc (Step End Mill) - SEM",
  SRM = "Mũi doa bậc (Step Reamer) - SRM",
}
export const stepCategories = [SkuCategoryEnum.SDR, SkuCategoryEnum.SEM, SkuCategoryEnum.SRM];

export enum OrderStatusEnum {
  PENDING = "pending", // chờ duyệt
  LACK = "lack", // thiếu hàng
  IN_PROGRESS = "in_progress", // đang thực hiện
  COMPLETED = "completed", // đã hoàn thành
  CANCELLED = "cancelled", // đã hủy
}

export enum OrderLineTypeEnum {
  NORMAL = "normal",
  RETURN = "return",
}

export const orderStatusMap: Record<OrderStatusEnum, string> = {
  [OrderStatusEnum.PENDING]: "Chờ duyệt",
  [OrderStatusEnum.LACK]: "Thiếu hàng",
  [OrderStatusEnum.IN_PROGRESS]: "Đang thực hiện",
  [OrderStatusEnum.COMPLETED]: "Đã hoàn thành",
  [OrderStatusEnum.CANCELLED]: "Đã hủy",
};

export enum FundTypeEnum {
  CASH = "cash",
  BANK = "bank",
}

export const fundTypeMap: Record<FundTypeEnum, string> = {
  cash: "Tiền mặt",
  bank: "Ngân hàng",
};

export enum IncomeExpenseTypeEnum {
  INCOME = "income", // Thu
  EXPENSE = "expense", // Chi
}
export const incomeExpenseTypeMap: Record<IncomeExpenseTypeEnum, string> = {
  income: "Thu tiền",
  expense: "Chi tiền",
};

export enum FundTransactionTypeEnum {
  INCREASE = "increase",
  DECREASE = "decrease",
}

export const fundTransactionTypeMap: Record<FundTransactionTypeEnum, string> = {
  [FundTransactionTypeEnum.INCREASE]: "Tăng",
  [FundTransactionTypeEnum.DECREASE]: "Giảm",
};

export enum FundTransactionRefTypeEnum {
  INCOME = "income",
  EXPENSE = "expense",
  TRANSFER = "transfer",
  ADJUSTMENT = "adjustment",
}
export const fundRefTypeMap: Record<FundTransactionRefTypeEnum, string> = {
  [FundTransactionRefTypeEnum.INCOME]: "Thu tiền",
  [FundTransactionRefTypeEnum.EXPENSE]: "Chi tiền",
  [FundTransactionRefTypeEnum.TRANSFER]: "Chuyển quỹ",
  [FundTransactionRefTypeEnum.ADJUSTMENT]: "Điều chỉnh quỹ",
};

export enum InventoryTransactionTypeEnum {
  IN = "in",
  OUT = "out",
}

export enum InventoryTransactionRefTypeEnum {
  IN = "IN", // phieu nhap
  OUT = "OUT", // phieu xuat
  ADJUSTMENT = "ADJUSTMENT", // phieu dieu chinh
  TRANSFER = "TRANSFER", // phieu chuyen kho
}

export const inventoryRefTypeMap: Record<InventoryTransactionRefTypeEnum, string> = {
  [InventoryTransactionRefTypeEnum.IN]: "Nhập kho",
  [InventoryTransactionRefTypeEnum.OUT]: "Xuất kho",
  [InventoryTransactionRefTypeEnum.ADJUSTMENT]: "Điều chỉnh tồn",
  [InventoryTransactionRefTypeEnum.TRANSFER]: "Chuyển kho",
};

export enum PartnerTypeEnum {
  CUSTOMER = "customer", // khách hàng
  SUPPLIER = "supplier", // nhà cung cấp
  SHIPPER = "shipper", // đơn vị vận chuyển
}
export const partnerTypeMap: Record<PartnerTypeEnum, string> = {
  [PartnerTypeEnum.CUSTOMER]: "Khách hàng",
  [PartnerTypeEnum.SUPPLIER]: "Nhà cung cấp",
  [PartnerTypeEnum.SHIPPER]: "Đơn vị vận chuyển",
};

export enum PaymentType {
  CASH = "cash",
  BANK = "bank",
}

export enum DiscountTypeEnum {
  AMOUNT = "amount",
  PERCENT = "percent",
}

export enum PartnerDebtSideEnum {
  PAYABLE = "payable", // phải trả
  RECEIVABLE = "receivable", // phải thu
}
export const partnerDebtSideMap: Record<PartnerDebtSideEnum, string> = {
  [PartnerDebtSideEnum.PAYABLE]: "Phải trả",
  [PartnerDebtSideEnum.RECEIVABLE]: "Phải thu",
};

export enum DebtDirectionEnum {
  INCREASE = "increase", // tăng nợ
  DECREASE = "decrease", // giảm nợ
}

export enum DebtRefTypeEnum {
  PURCHASE = "purchase", // nhập hàng
  SALE = "sale", // bán hàng
  PURCHASE_RETURN = "purchase_return", // trả hàng nhà cung cấp
  SALE_RETURN = "sale_return", // trả hàng khách hàng

  INCOME = "income", // thu tiền
  EXPENSE = "expense", // chi tiền
  DEBT_OFFSET = "debt_offset", // đối trừ công nợ
  ADJUSTMENT = "adjustment", // điều chỉnh công nợ

  SHIPPING_FEE = "shipping_fee", // phí vận chuyển
}
export const debtRefTypeMap: Record<DebtRefTypeEnum, string> = {
  [DebtRefTypeEnum.PURCHASE]: "Nhập hàng",
  [DebtRefTypeEnum.SALE]: "Bán hàng",
  [DebtRefTypeEnum.PURCHASE_RETURN]: "Trả hàng nhà cung cấp",
  [DebtRefTypeEnum.SALE_RETURN]: "Trả hàng khách hàng",
  [DebtRefTypeEnum.INCOME]: "Thu tiền",
  [DebtRefTypeEnum.EXPENSE]: "Chi tiền",
  [DebtRefTypeEnum.DEBT_OFFSET]: "Đối trừ công nợ",
  [DebtRefTypeEnum.ADJUSTMENT]: "Điều chỉnh công nợ",
  [DebtRefTypeEnum.SHIPPING_FEE]: "Phí vận chuyển",
};
export enum OrderTypeEnum {
  PURCHASE = "purchase",
  SALE = "sale",
  PURCHASE_RETURN = "purchase_return",
  SALE_RETURN = "sale_return",
}
export const orderTypeMap: Record<OrderTypeEnum, string> = {
  [OrderTypeEnum.PURCHASE]: "Đơn nhập hàng",
  [OrderTypeEnum.SALE]: "Đơn bán hàng",
  [OrderTypeEnum.PURCHASE_RETURN]: "Đơn trả hàng NCC",
  [OrderTypeEnum.SALE_RETURN]: "Đơn KH trả hàng",
};

export enum LoyaltyPointTransactionTypeEnum {
  INCREASE = "increase", // Tăng điểm
  DECREASE = "decrease", // Giảm điểm
}

export enum LoyaltyPointRefTypeEnum {
  ORDER = "order", // Từ đơn hàng (SALE hoặc SALE_RETURN)
  ADJUSTMENT = "adjustment", // Điều chỉnh thủ công
}

export const loyaltyPointRefTypeMap: Record<LoyaltyPointRefTypeEnum, string> = {
  [LoyaltyPointRefTypeEnum.ORDER]: "Đơn hàng",
  [LoyaltyPointRefTypeEnum.ADJUSTMENT]: "Điều chỉnh",
};

export enum ProductionStatusEnum {
  DRAFT = "draft", // Nháp
  IN_PROGRESS = "in_progress", // Đang sản xuất
  COMPLETED = "completed", // Hoàn thành
  CANCELLED = "cancelled", // Hủy
}

export const productionStatusMap: Record<ProductionStatusEnum, string> = {
  [ProductionStatusEnum.DRAFT]: "Nháp",
  [ProductionStatusEnum.IN_PROGRESS]: "Đang sản xuất",
  [ProductionStatusEnum.COMPLETED]: "Hoàn thành",
  [ProductionStatusEnum.CANCELLED]: "Hủy",
};

export enum InventoryTypeEnum {
  IMPORT = "import",
  EXPORT = "export",
}

export enum TableTypeEnum {
  SMALL = "small",
  MEDIUM = "medium",
  LARGE = "large",
}
export const tableTypeMap: Record<TableTypeEnum, string> = {
  [TableTypeEnum.SMALL]: "Nhỏ (1-2 chỗ)",
  [TableTypeEnum.MEDIUM]: "Trung bình (3-4 chỗ)",
  [TableTypeEnum.LARGE]: "Lớn (≥ 5 chỗ)",
};
export const chairCountMap = {
  [TableTypeEnum.SMALL]: 2,
  [TableTypeEnum.MEDIUM]: 4,
  [TableTypeEnum.LARGE]: 8,
};

export enum TableShapeEnum {
  SQUARE = "square",
  ROUND = "round",
  RECTANGLE = "rectangle",
}
