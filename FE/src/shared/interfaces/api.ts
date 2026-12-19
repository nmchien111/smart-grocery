import { SortOrderEnum } from "../constants/enum";

export interface ApiRequestQuery {
  startAt?: string;
  endAt?: string;
  offsetAt?: string;
  page?: number;
  size?: number;
  keyword?: string;
  type?: string;
  status?: string;
  sortBy?: string;
  sortOrder?: SortOrderEnum;
  reload?: boolean;
  isLocked?: boolean;
}

export interface PayloadWithSubId {
  id: string;
  [key: string]: string;
}

export interface PayloadWithOrderId {
  id: string;
  orderId: string;
}

export interface ImportExcelData {
  url: string;
}

export interface ConfirmData {
  productId: string;
}

export interface ActionProps {
  productId: string;
  oId?: string;
  timeAt?: string;
}

export interface UpdateFileProps {
  productId: string;
  url: string;
}
export interface PaginationProps {
  totalRecords: number;
  size: number;
  totalPages: number;
  currentPage: number;
}

export interface MenuProps {
  label: string;
  value: number;
}

export interface BaseFailurePayload {
  message: string;
  errors: BaseError[];
}

export type SummaryKey =
  | "total"
  | "totalUnread"
  | "beginningBalance"
  | "endingBalance"
  | "totalIncome"
  | "totalExpense"
  | "totalProductAmount"
  | "totalProductDiscountAmount"
  | "totalDiscountAmount"
  | "totalTaxAmount"
  | "totalOrderAmount"
  | "totalPaidAmount"
  | "totalOutstandingAmount"
  | "totalGrossAmount"
  | "totalLineDiscountAmount"
  | "totalOrderDiscountAmount"
  | "totalNetAmount"
  | "totalAmount"
  | "totalIncreaseAmount"
  | "totalDecreaseAmount"
  | "totalLoyaltyPointsUsed"

  // TODO: Tồn kho
  | "closingAmount"
  | "closingQty"
  | "decreaseAmount"
  | "decreaseQty"
  | "increaseAmount"
  | "increaseQty"
  | "openingAmount"
  | "openingQty"
  // TODO: Trạng thái công trình
  | "totalPlanning"
  | "totalInProgress"
  | "totalOnHold"
  | "totalCompleted"
  | "totalOverdue"
  | "totalCancelled"
  | "totalInQty"
  | "totalInAmount"
  | "totalOutQty"
  | "totalOutAmount"
  | "openingBalance"
  | "closingBalance"
  | "totalAdjustmentQty"
  | "totalAdjustmentAmount"
  | "totalAdjustmentAmount"
  | "totalOffsetAmount"
  // TODO: Điểm tích lũy
  | "openingPoints"
  | "closingPoints"
  | "increasePoints"
  | "decreasePoints"
  | "pointsEarned"
  | "pointsRedeemed"
  | "openingRevenue"
  | "closingRevenue"
  | "revenueEarned";

export type SummaryData = {
  [key in SummaryKey]: number;
};

// ===== Types =====
export interface BaseError {
  message: string;
  field: string;
}

export interface ApiResponse<T = any> {
  statusCode: number;
  success: boolean;
  message: string;
  data?: T;
  pagination?: PaginationProps;
  summary?: SummaryData | null;
  menu: MenuProps[];
  detailError?: BaseError[];
}
