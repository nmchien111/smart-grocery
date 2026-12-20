import { injectable } from "inversify";
import { DatabaseConfig } from "@/config/database";
import { FridgeItem } from "@/database/models/FridgeItem";
import { InventoryTransaction } from "@/database/models/InventoryTransaction";
import { InventoryTransactionTypeEnum } from "@/shared/constants/enum";
import { ReportSummary } from "./report.types";

@injectable()
export class ReportService {
  async getSummary(): Promise<ReportSummary> {
    const txRepo = DatabaseConfig.getRepository(InventoryTransaction);
    const fridgeRepo = DatabaseConfig.getRepository(FridgeItem);

    const [
      totalPurchasedTransactions,
      totalCookedTransactions,
      totalExpiredWasteTransactions,
      fridgeItems,
    ] = await Promise.all([
      txRepo.count({ where: { type: InventoryTransactionTypeEnum.PURCHASE_IN } as any }),
      txRepo.count({ where: { type: InventoryTransactionTypeEnum.COOK_OUT } as any }),
      txRepo.count({ where: { type: InventoryTransactionTypeEnum.EXPIRE_WASTE } as any }),
      fridgeRepo.find(),
    ]);

    const now = new Date();
    const threeDaysLater = new Date(now.getTime() + 3 * 24 * 60 * 60 * 1000);
    const expiringSoonCount = fridgeItems.filter(
      (item) =>
        item.expiryDate &&
        new Date(item.expiryDate) >= now &&
        new Date(item.expiryDate) <= threeDaysLater,
    ).length;

    return {
      totalPurchasedTransactions,
      totalCookedTransactions,
      totalExpiredWasteTransactions,
      totalFridgeItems: fridgeItems.length,
      expiringSoonCount,
    };
  }
}
