import { EntityManager } from "typeorm";
import Decimal from "decimal.js";
import { FridgeItem } from "@/database/models/FridgeItem";
import { InventoryTransaction } from "@/database/models/InventoryTransaction";
import {
  InventoryTransactionRefTypeEnum,
  InventoryTransactionTypeEnum,
  InventoryWasteReasonEnum,
} from "@/shared/constants/enum";
import { BadRequestError } from "@/shared/types/errors";

interface InventoryTransactionInput {
  item: FridgeItem;
  actorId: string;
  transactionType: InventoryTransactionTypeEnum;
  quantityBefore: Decimal;
  quantityDelta: Decimal;
  referenceType: InventoryTransactionRefTypeEnum;
  referenceId?: string | null;
  referenceDetailId?: string | null;
  wasteReason?: InventoryWasteReasonEnum | null;
  unitCost?: string | null;
  valueDelta?: string | null;
  note?: string | null;
}

export async function appendInventoryTransaction(
  manager: EntityManager,
  input: InventoryTransactionInput,
): Promise<InventoryTransaction> {
  const { item, quantityBefore, quantityDelta } = input;
  const quantityAfter = new Decimal(item.quantity);
  if (
    !quantityBefore.isFinite() || !quantityDelta.isFinite() || !quantityAfter.isFinite() ||
    quantityBefore.isNegative() || quantityAfter.isNegative() || quantityDelta.isZero() ||
    quantityBefore.decimalPlaces() > 2 || quantityDelta.decimalPlaces() > 2 ||
    quantityAfter.decimalPlaces() > 2 || !quantityBefore.plus(quantityDelta).eq(quantityAfter)
  ) {
    throw new BadRequestError("Biến động số lượng kho không hợp lệ");
  }

  return manager.save(
    InventoryTransaction,
    manager.create(InventoryTransaction, {
      householdId: item.householdId,
      fridgeItemId: item.id,
      ingredientId: item.ingredientId,
      unitId: item.unitId,
      transactionType: input.transactionType,
      wasteReason: input.wasteReason ?? null,
      quantityBefore: quantityBefore.toFixed(2),
      quantityDelta: quantityDelta.toFixed(2),
      quantityAfter: quantityAfter.toFixed(2),
      unitCost: input.unitCost ?? null,
      valueDelta: input.valueDelta ?? null,
      referenceType: input.referenceType,
      referenceId: input.referenceId ?? null,
      referenceDetailId: input.referenceDetailId ?? null,
      actorId: input.actorId,
      creatorId: input.actorId,
      note: input.note ?? null,
    }),
  );
}
