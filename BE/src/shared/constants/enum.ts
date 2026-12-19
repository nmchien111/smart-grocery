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
  USER = "user",
  ORDER = "order",
  ORDER_LINE = "order_line",
  PRODUCTION = "production",
}

export enum ActionTypeEnum {
  CREATE = "CREATE",
  UPDATE = "UPDATE",
  DELETE = "DELETE",
  PENDING = "PENDING",
  FAILED = "FAILED",
  UNFIXED = "UNFIXED",
  DAILY_WARNING = "DAILY_WARNING",
  REPLY = "REPLY",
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
  NOTIFICATION = "notification",
  ROLE = "role",
  SKU = "sku",
  MATERIAL = "material",
  CUSTOMER = "customer",
  ATTRIBUTE = "attribute",
  ORDER = "order",
  WAREHOUSE = "warehouse",
}

export enum FileStatusEnum {
  PENDING = "pending",
  ACTIVE = "active",
  ARCHIVED = "archived",
}

export enum OrderStatusEnum {
  PENDING = "pending",
  NG = "ng",
  LACK = "lack", // thieu hang
  COMPLETED = "completed",
  IN_PROGRESS = "in_progress",
  CANCELLED = "cancelled",
}

export enum StockTypeEnum {
  SKU = "sku",
  MATERIAL = "material",
}

export enum WarehouseTransactionTypeEnum {
  IN = "in",
  OUT = "out",
}

export enum ReferenceTypeEnum {
  IN = "IN", // phieu nhap
  OUT = "OUT", // phieu xuat
  ADJUSTMENT = "ADJUSTMENT", // phieu dieu chinh
  TRANSFER = "TRANSFER", // phieu chuyen kho
}

export enum CustomerTypeEnum {
  CUSTOMER = "customer",
  SUPPLIER = "supplier",
}

export enum InventoryTypeEnum {
  IN = "IN",
  OUT = "OUT",
}

export enum ProductionStatusEnum {
  DRAFT = "draft", // Nháp
  IN_PROGRESS = "in_progress", // Đang sản xuất
  COMPLETED = "completed", // Hoàn thành
  CANCELLED = "cancelled", // Hủy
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

export enum WarehouseName {
  KHO_THANH_PHAM = "Kho Thành Phẩm",
  KHO_NGUYEN_VAT_LIEU = "Kho Nguyên Vật Liệu",
  KHO_HANG_MAI = "Kho Hàng Mài",
}
