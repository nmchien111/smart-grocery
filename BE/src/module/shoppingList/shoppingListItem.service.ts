import { FridgeItem } from "@/database/models/FridgeItem";
import { ShoppingListItem } from "@/database/models/ShoppingListItem";
import { validateIngredientUnit } from "@/module/ingredient/ingredient-unit.validation";
import DatabaseConfig from "@/config/database";
import { withTransaction } from "@/shared/base/TransactionManager";
import { ConflictError, NotFoundError } from "@/shared/types/errors";
import { ShoppingListStatusEnum } from "@/shared/constants/enum";
import { injectable } from "inversify";
import { EntityManager, FindOptionsSelect } from "typeorm";
import { getShoppingListForUser } from "./shoppingList.access";
import {
  CreateShoppingListItemDto,
  ShoppingListItemQueryDto,
  UpdateShoppingListItemDto,
} from "./shoppingList.validator";
import { recalculateShoppingListTotal } from "./shoppingList.util";

const itemSelect: FindOptionsSelect<ShoppingListItem> = {
  id: true,
  shoppingListId: true,
  ingredientId: true,
  unitId: true,
  quantity: true,
  totalPrice: true,
  isPurchased: true,
  createdAt: true,
  updatedAt: true,
  ingredient: { id: true, name: true },
  unit: { id: true, name: true },
};

@injectable()
export class ShoppingListItemService {
  private async assertEditableList(
    manager: EntityManager,
    listId: string,
    userId: string,
  ): Promise<void> {
    const list = await getShoppingListForUser(manager, listId, userId, true);
    if (list.status === ShoppingListStatusEnum.COMPLETED) {
      throw new ConflictError("Danh sách đã hoàn thành");
    }
  }

  private async findItemForWrite(
    manager: EntityManager,
    listId: string,
    itemId: string,
  ): Promise<ShoppingListItem> {
    const item = await manager.findOne(ShoppingListItem, {
      where: { id: itemId, shoppingListId: listId },
      lock: { mode: "pessimistic_write" },
    });
    if (!item) throw new NotFoundError("Không tìm thấy món trong danh sách");
    return item;
  }

  private async assertNotLinkedToFridge(
    manager: EntityManager,
    itemId: string,
    message: string,
  ): Promise<void> {
    const fridgeItem = await manager.findOne(FridgeItem, {
      where: { shoppingListItemId: itemId },
      select: { id: true },
      withDeleted: true,
    });
    if (fridgeItem) throw new ConflictError(message);
  }

  private async findItem(
    manager: EntityManager,
    listId: string,
    itemId: string,
  ): Promise<ShoppingListItem> {
    const item = await manager.findOne(ShoppingListItem, {
      where: { id: itemId, shoppingListId: listId },
      select: itemSelect,
      relations: { ingredient: true, unit: true },
    });
    if (!item) throw new NotFoundError("Không tìm thấy món trong danh sách");
    return item;
  }

  async list(listId: string, userId: string, query: ShoppingListItemQueryDto) {
    const manager = DatabaseConfig.manager;
    await getShoppingListForUser(manager, listId, userId);
    const [data, totalRecords] = await manager.findAndCount(ShoppingListItem, {
      where: { shoppingListId: listId },
      select: itemSelect,
      relations: { ingredient: true, unit: true },
      order: { createdAt: "ASC", id: "ASC" },
      skip: (query.page - 1) * query.size,
      take: query.size,
    });
    return {
      data,
      pagination: {
        totalRecords,
        currentPage: query.page,
        size: query.size,
        totalPages: Math.ceil(totalRecords / query.size),
      },
    };
  }

  async get(listId: string, itemId: string, userId: string) {
    const manager = DatabaseConfig.manager;
    await getShoppingListForUser(manager, listId, userId);
    return this.findItem(manager, listId, itemId);
  }

  async create(
    listId: string,
    userId: string,
    data: CreateShoppingListItemDto,
  ) {
    return withTransaction(async (manager) => {
      await this.assertEditableList(manager, listId, userId);
      await validateIngredientUnit(manager, data.ingredientId, data.unitId);
      const item = await manager.save(
        ShoppingListItem,
        manager.create(ShoppingListItem, {
          ...data,
          shoppingListId: listId,
          creatorId: userId,
        }),
      );
      await recalculateShoppingListTotal(manager, listId, userId);
      return this.findItem(manager, listId, item.id);
    });
  }

  async update(
    listId: string,
    itemId: string,
    userId: string,
    data: UpdateShoppingListItemDto,
  ) {
    return withTransaction(async (manager) => {
      await this.assertEditableList(manager, listId, userId);
      const item = await this.findItemForWrite(manager, listId, itemId);

      const ingredientId = data.ingredientId ?? item.ingredientId;
      const unitId = data.unitId ?? item.unitId;
      if (ingredientId !== item.ingredientId || unitId !== item.unitId) {
        await this.assertNotLinkedToFridge(
          manager,
          item.id,
          "Không thể đổi nguyên liệu hoặc đơn vị của món đã nhập kho",
        );
      }

      await validateIngredientUnit(manager, ingredientId, unitId);
      await manager.update(ShoppingListItem, item.id, {
        ...data,
        updaterId: userId,
      });
      await recalculateShoppingListTotal(manager, listId, userId);
      return this.findItem(manager, listId, item.id);
    });
  }

  async delete(listId: string, itemId: string, userId: string): Promise<void> {
    await withTransaction(async (manager) => {
      await this.assertEditableList(manager, listId, userId);
      const item = await this.findItemForWrite(manager, listId, itemId);
      await this.assertNotLinkedToFridge(
        manager,
        item.id,
        "Không thể xóa món đã được nhập kho",
      );
      await manager.delete(ShoppingListItem, item.id);
      await recalculateShoppingListTotal(manager, listId, userId);
    });
  }
}
