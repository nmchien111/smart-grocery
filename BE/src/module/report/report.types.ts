export const REPORT_TYPES = {
  ReportController: Symbol.for("ReportController"),
  ReportService: Symbol.for("ReportService"),
  ReportRouter: Symbol.for("ReportRouter"),
};

export interface ReportSummary {
  totalPurchasedTransactions: number;
  totalCookedTransactions: number;
  totalExpiredWasteTransactions: number;
  totalFridgeItems: number;
  expiringSoonCount: number;
}
