import { FormInstance } from "antd";
import { DefaultOptionType } from "antd/es/select";
import { SelectProps as AntdSelectProps } from "antd";
import { ApiRequestQuery, BaseError, PaginationProps } from "./api";
import { AttributeTypeEnum, SortOrderEnum } from "@/shared/constants/enum";
import { Entity } from "@/shared/base/entity";

export type ThemeMode = "light" | "dark";

export interface SelectProps<T, TQuery extends ApiRequestQuery = any> extends Omit<
  AntdSelectProps<string, DefaultOptionType>,
  "value" | "onChange" | "options"
> {
  value?: string;
  onChange?: (value: string) => void;
  defaultData?: T | null;
  hideOptions?: T[];
  onChangeData?: (value: T | undefined) => void;
  options?: T[];
  ref?: React.Ref<any>;
  offsetAt?: string;
  query?: TQuery;
}

export interface MultipleSelectProps<T, TQuery extends ApiRequestQuery = any> extends Omit<
  AntdSelectProps<string[], DefaultOptionType>,
  "value" | "onChange" | "options" | "status" | "mode"
> {
  value?: string[];
  onChange?: (value: string[]) => void;
  defaultData?: T[];
  hideOptions?: T[];
  onChangeData?: (value: T[]) => void;
  options?: T[];
  ref?: React.Ref<any>;
  query?: TQuery;
  offsetAt?: string;
}

export interface AddUpdateModalProps<T> {
  open: boolean;
  editData?: T;
  errors?: BaseError[] | null;
  loading?: boolean;
  type?: string;
  form?: FormInstance<any>;
  onClose: () => void;
  onEdit?: (data: Partial<T>) => void;
  onAdd?: (data: T) => void;
}

export interface DetailModalProps<T> {
  open: boolean;
  data: T;
  loading?: boolean;
  type?: string;
  onClose: () => void;
  onEdit?: (data: Partial<T>) => void;
}

export interface Address {
  state?: string; // Tỉnh/Thành phố
  ward?: string; // Phường/Xã
  detail?: string; // Địa chỉ chi tiết
}

export interface DocumentModel {
  name: string; // Tên tài liệu
  url: string; // Đường dẫn đến tài liệu
}

export interface FilterItemProps {
  key: string;
  value: number;
  text: string;
}

// * === Hook Interface ===
export interface UseDataParams extends ApiRequestQuery {
  id?: string;
  isLocked?: boolean;
  filter?: Filter;
  ranger?: Ranger;
  search?: Search;
  reload?: boolean;
  offsetAt?: string;
  onCloseModal?: (data?: { isAdded?: boolean; isUpdated?: boolean; isDeleted?: boolean }) => void;
}

// * === Filter Interface ===
export interface ListItemProps<T = any> {
  dataSource: T[];
  pagination?: PaginationProps | null;
  loading?: boolean;
  onClick?: (data: T) => void;
  setPage?: (page: number) => void;
}

// * === Manager Moadel Interface ===
export interface ManagerModalProps<T> {
  open: boolean;
  loading?: boolean;
  selectedValue?: string | null;
  dataSource: T[];
  label: string;
  dataType?: "string" | "number";
  validateFormat?: boolean;
  type?: AttributeTypeEnum;
  onClose: () => void;
  onAdd?: (data: T) => void;
  onEdit?: (data: T) => void;
  onDelete?: (data: T) => void;
  onSelect: (data: T) => void;
}
export interface MultipleManagerModalProps<T> {
  open: boolean;
  loading?: boolean;
  selectedValues?: string[] | null;
  dataSource: T[];
  label: string;
  dataType?: "string" | "number";
  validateFormat?: boolean;
  type?: AttributeTypeEnum;
  onClose: () => void;
  onAdd?: (data: T) => void;
  onEdit?: (data: T) => void;
  onDelete?: (data: T) => void;
  onSelect: (data: T[]) => void;
}

// * === Add Modal Interface ===
export interface AddModalProps<T> {
  open: boolean;
  loading?: boolean;
  onClose: () => void;
  onAdd: (data: T) => void;
}

// * === Filter Interface ===
export type FilterKey =
  | "userIds"
  | "partnerIds"
  | "supplierIds"
  | "customerIds"
  | "warehouseIds"
  | "shipperIds"
  | "fundIds"
  | "skuIds"
  | "materialIds"
  | "productCategoryIds"
  | "unitIds"
  | "customerGroupIds"
  | "productionIds"
  | "orderIds"
  | "serviceIds"
  | "coatingIds"
  | "customerGroupId";
export type Filter = {
  [key in FilterKey]?: any[];
};

export type RangeOperator = "Gte" | "Gt" | "Eq" | "Lte" | "Lt";

export type RangerKey =
  // TODO: PRODUCT
  | "taxRate"
  | "costPrice"
  | "price"
  | "stockQty"
  | "stockValue"

  // TODO: ORDER
  | "grossAmount"
  | "subtotal"
  | "lineDiscountAmount"
  | "orderDiscountAmount"
  | "netAmount"
  | "taxAmount"
  | "totalAmount"
  | "amount"
  | "totalStockQty"
  | "totalStockValue"

  // TODO: Inventory Transaction
  | "quantity"
  | "quantityInBaseUnit"
  | "totalCost"
  | "openingQty"
  | "openingAmount"
  | "closingQty"
  | "closingAmount"
  | "increaseQty"
  | "increaseAmount"
  | "decreaseQty"
  | "decreaseAmount"
  | "totalQuantity"
  | "totalValue"

  // TODO: Transfer & Adjustment
  | "totalAdjustmentQty"
  | "totalAdjustmentAmount"
  | "totalTransferQty"
  | "totalTransferAmount"
  | "countedAmount"
  | "expectedAmount"
  | "deltaAmount"

  // TODO: Partner
  | "loyaltyPoints"
  | "totalRevenue"

  // TODO: Production
  | "importedQuantity";

export type Ranger = {
  [key in `${RangerKey}${RangeOperator}`]?: number;
};

export type RangerItem = {
  key: RangerKey;
  label: string;
};

export type SearchItem = {
  key: string;
  label: string;
};

export type Search = {
  [key: string]: string | undefined;
};

export interface SortValue {
  sortBy?: string;
  sortOrder?: SortOrderEnum;
}
export interface SortItem {
  label: string;
  value: string;
  ascLabel: string;
  descLabel: string;
}

export type PartialFilterProps<T extends Entity = any> = {
  // filterKey: string;
  // value?: string[];
  // onChange?: (value?: string[]) => void;
  data: T[];
  setData: (data: T[]) => void;
};

export function checkIsSameArray<T extends Entity>(arr1: T[], arr2: T[]) {
  const newIds = new Set(arr2.map((i) => i.id));
  return arr1.length === arr2.length && arr1.every((p) => newIds.has(p.id));
}
