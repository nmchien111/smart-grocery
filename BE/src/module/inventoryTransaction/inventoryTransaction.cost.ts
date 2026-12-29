import Decimal from "decimal.js";
import { EntityManager } from "typeorm";
import { FridgeItem } from "@/database/models/FridgeItem";
import { InventoryTransaction } from "@/database/models/InventoryTransaction";
import { InventoryTransactionTypeEnum } from "@/shared/constants/enum";
import { ConflictError } from "@/shared/types/errors";

const CostDecimal = Decimal.clone({ precision: 40 });

export async function getWithdrawalCost(
  manager: EntityManager,
  item: FridgeItem,
  before: Decimal,
  after: Decimal,
): Promise<{ unitCost: string | null; valueDelta: string | null }> {
  const purchases = await manager.find(InventoryTransaction, {
    where: {
      householdId: item.householdId,
      fridgeItemId: item.id,
      transactionType: InventoryTransactionTypeEnum.PURCHASE_IN,
    },
    take: 2,
  });
  if (purchases.length > 1) {
    throw new ConflictError("Lô có nhiều giao dịch nhập kho, không thể xác định giá vốn");
  }
  const purchase = purchases[0];
  if (!purchase || purchase.valueDelta === null) {
    return { unitCost: null, valueDelta: null };
  }

  const initialQuantity = new CostDecimal(purchase.quantityDelta);
  const initialValue = new CostDecimal(purchase.valueDelta);
  if (
    purchase.ingredientId !== item.ingredientId ||
    purchase.unitId !== item.unitId ||
    !initialQuantity.isFinite() || !initialQuantity.gt(0) ||
    !initialValue.isFinite() || initialValue.isNegative() ||
    !new CostDecimal(purchase.quantityBefore).isZero() ||
    !new CostDecimal(purchase.quantityAfter).eq(initialQuantity) ||
    !before.isFinite() || !after.isFinite() ||
    before.gt(initialQuantity) || after.isNegative() || after.gt(before)
  ) {
    throw new ConflictError("Dữ liệu nhập kho không phù hợp để xác định giá vốn của lô");
  }

  const remainingValue = (quantity: Decimal) =>
    initialValue.times(quantity).div(initialQuantity).toDecimalPlaces(2, Decimal.ROUND_HALF_UP);
  return {
    unitCost: initialValue.div(initialQuantity).toFixed(6, Decimal.ROUND_HALF_UP),
    valueDelta: remainingValue(after).minus(remainingValue(before)).toFixed(2),
  };
}
