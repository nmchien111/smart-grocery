import { injectable, inject } from "inversify";
import { Request } from "express";
import { BaseService } from "@/shared/base/BaseService";
import { FridgeItemRepository } from "./fridgeItem.repository";
import { FridgeItem } from "@/database/models/FridgeItem";
import { DeepPartial, EntityManager } from "typeorm";
import DatabaseConfig from "@/config/database";
import {
  FridgeItemStatusEnum,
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
    return DatabaseConfig.manager.transaction(async (manager) => {
      const householdId = await getShoppingHouseholdId(manager, userId);

      const current = await manager.findOne(FridgeItem, {
        where: { id, householdId },
        lock: { mode: "pessimistic_write" },
      });
      if (!current)
        throw new NotFoundError("Không tìm thấy thực phẩm trong kho");

      const currentQty = Number(current.quantity);
      if (quantity > currentQty) {
        throw new BadRequestError("Số lượng dùng vượt quá tồn kho hiện tại");
      }

      const nextQty = Number((currentQty - quantity).toFixed(2));
      current.quantity = nextQty;
      if (nextQty <= 0) {
        current.status = FridgeItemStatusEnum.CONSUMED;
      }

      return manager.save(FridgeItem, current);
    });
  }
}
