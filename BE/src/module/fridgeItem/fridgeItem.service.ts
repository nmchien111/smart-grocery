import { injectable, inject } from "inversify";
import { Request } from "express";
import { BaseService } from "@/shared/base/BaseService";
import { FridgeItemRepository } from "./fridgeItem.repository";
import { FridgeItem } from "@/database/models/FridgeItem";
import { InventoryTransaction } from "@/database/models/InventoryTransaction";
import Decimal from "decimal.js";
import { DeepPartial, EntityManager } from "typeorm";
import DatabaseConfig from "@/config/database";
import {
  FridgeItemStatusEnum,
  InventoryTransactionRefTypeEnum,
  InventoryTransactionTypeEnum,
  StorageLocationEnum,
} from "@/shared/constants/enum";
import { getShoppingHouseholdId } from "@/module/shoppingList/shoppingList.access";
import { NotFoundError } from "@/shared/types/errors";
import { AuthUtils } from "@/shared/utils/auth.utils";
import { FRIDGE_ITEM_TYPES } from "./fridgeItem.types";
import { BadRequestError, ForbiddenError } from "@/shared/types/errors";
import { ErrorsMessages } from "@/shared/constants/errors";
import { isSystemAdmin } from "@/shared/middleware/permission.middleware";
import { validateIngredientUnit } from "@/module/ingredient/ingredient-unit.validation";
import { appendInventoryTransaction } from "@/module/inventoryTransaction/inventoryTransaction.writer";
import { getWithdrawalCost } from "@/module/inventoryTransaction/inventoryTransaction.cost";
import { ConsumeFridgeItemSchema, WasteFridgeItemDto, WasteFridgeItemSchema } from "./fridgeItem.validator";

@injectable()
export class FridgeItemService extends BaseService<FridgeItem> {
  protected repository: FridgeItemRepository;
  protected uniqueFields: (keyof FridgeItem)[] = [];
  protected searchableFields = ["name", "code", "phone", "email"];

  constructor(
    @inject(FRIDGE_ITEM_TYPES.FridgeItemRepository)
    repository: FridgeItemRepository,
  ) {
    super();
    this.repository = repository;
  }

  async validateBeforeCreate(
    data: DeepPartial<FridgeItem>,
    manager: EntityManager,
  ): Promise<void> {
    await validateIngredientUnit(manager, data.ingredientId, data.unitId);
  }

  async validateBeforeUpdate(
    id: string,
    data: Partial<FridgeItem>,
    manager: EntityManager,
  ): Promise<void> {
    const current = await manager.findOne(FridgeItem, {
      where: { id },
      lock: { mode: "pessimistic_write" },
    });
    if (!current)
      throw new BadRequestError("Không tìm thấy thực phẩm trong kho");
    await validateIngredientUnit(
      manager,
      data.ingredientId === undefined
        ? current.ingredientId
        : data.ingredientId,
      data.unitId === undefined ? current.unitId : data.unitId,
    );
  }

  async moveLocation(
    id: string,
    userId: string,
    nextLocation: StorageLocationEnum,
  ): Promise<FridgeItem> {
    return DatabaseConfig.manager.transaction(async (manager) => {
      const householdId = await getShoppingHouseholdId(manager, userId);

      const current = await manager.findOne(FridgeItem, {
        where: { id, householdId },
        lock: { mode: "pessimistic_write" },
      });

      if (!current) {
        throw new NotFoundError("Không tìm thấy thực phẩm trong kho");
      }

      if (current.location === nextLocation) {
        return current;
      }

      current.location = nextLocation;
      return manager.save(FridgeItem, current);
    });
  }

  async consume(
    id: string,
    userId: string,
    quantity: number,
  ): Promise<FridgeItem> {
    const parsed = ConsumeFridgeItemSchema.safeParse({ quantity });
    if (!parsed.success) throw new BadRequestError("Số lượng dùng không hợp lệ");

    return DatabaseConfig.manager.transaction(async (manager) => {
      const householdId = await getShoppingHouseholdId(manager, userId, true);

      const current = await manager.findOne(FridgeItem, {
        where: { id, householdId },
        lock: { mode: "pessimistic_write" },
      });
      if (!current)
        throw new NotFoundError("Không tìm thấy thực phẩm trong kho");

      if (
        current.status !== FridgeItemStatusEnum.AVAILABLE &&
        current.status !== FridgeItemStatusEnum.EXPIRED
      ) {
        throw new BadRequestError("Lô thực phẩm không còn để tiêu thụ");
      }

      const before = new Decimal(current.quantity);
      const amount = new Decimal(parsed.data.quantity);
      if (!before.isFinite() || before.isNegative() || before.decimalPlaces() > 2) {
        throw new BadRequestError("Số lượng tồn kho không hợp lệ");
      }
      if (amount.gt(before)) {
        throw new BadRequestError("Số lượng dùng vượt quá tồn kho hiện tại");
      }

      const after = before.minus(amount);
      const cost = await getWithdrawalCost(manager, current, before, after);
      current.quantity = after.toNumber();
      current.updaterId = userId;
      if (after.isZero()) {
        current.status = FridgeItemStatusEnum.CONSUMED;
      }

      const item = await manager.save(FridgeItem, current);
      await appendInventoryTransaction(manager, {
        item,
        actorId: userId,
        transactionType: InventoryTransactionTypeEnum.COOK_OUT,
        quantityBefore: before,
        quantityDelta: amount.negated(),
        referenceType: InventoryTransactionRefTypeEnum.COOK,
        ...cost,
      });
      return item;
    });
  }

  async recordWaste(
    id: string,
    userId: string,
    data: WasteFridgeItemDto,
  ): Promise<{ item: FridgeItem; transaction: InventoryTransaction }> {
    const parsed = WasteFridgeItemSchema.safeParse(data);
    if (!parsed.success) throw new BadRequestError("Thông tin lãng phí không hợp lệ");

    return DatabaseConfig.manager.transaction(async (manager) => {
      const householdId = await getShoppingHouseholdId(manager, userId, true);
      const current = await manager.findOne(FridgeItem, {
        where: { id, householdId },
        lock: { mode: "pessimistic_write" },
      });
      if (!current) throw new NotFoundError("Không tìm thấy thực phẩm trong kho");
      if (
        current.status !== FridgeItemStatusEnum.AVAILABLE &&
        current.status !== FridgeItemStatusEnum.EXPIRED
      ) {
        throw new BadRequestError("Lô thực phẩm không còn để ghi nhận lãng phí");
      }

      const before = new Decimal(current.quantity);
      const quantity = new Decimal(parsed.data.quantity);
      if (!before.isFinite() || before.isNegative() || before.decimalPlaces() > 2) {
        throw new BadRequestError("Số lượng tồn kho không hợp lệ");
      }
      if (quantity.gt(before)) {
        throw new BadRequestError("Số lượng lãng phí vượt quá tồn kho hiện tại");
      }
      const after = before.minus(quantity);
      const cost = await getWithdrawalCost(manager, current, before, after);
      current.quantity = after.toNumber();
      if (after.isZero()) current.status = FridgeItemStatusEnum.DISCARDED;
      current.updaterId = userId;
      const item = await manager.save(FridgeItem, current);
      const transaction = await appendInventoryTransaction(manager, {
        item,
        actorId: userId,
        transactionType: InventoryTransactionTypeEnum.WASTE,
        wasteReason: parsed.data.reason,
        quantityBefore: before,
        quantityDelta: quantity.negated(),
        referenceType: InventoryTransactionRefTypeEnum.WASTE,
        note: parsed.data.note,
        ...cost,
      });
      return { item, transaction };
    });
  }
}
