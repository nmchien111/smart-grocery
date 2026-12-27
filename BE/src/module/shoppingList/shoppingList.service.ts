import DatabaseConfig from "@/config/database";
import { FridgeItem } from "@/database/models/FridgeItem";
import { ShoppingList } from "@/database/models/ShoppingList";
import { ShoppingListItem } from "@/database/models/ShoppingListItem";
import { BaseService } from "@/shared/base/BaseService";
import { withTransaction } from "@/shared/base/TransactionManager";
import { ConflictError, ForbiddenError } from "@/shared/types/errors";
import { inject, injectable } from "inversify";
import { FindOptionsSelect } from "typeorm";
import Decimal from "decimal.js";
import { ShoppingListStatusEnum } from "@/shared/constants/enum";
import { validateIngredientUnit } from "@/module/ingredient/ingredient-unit.validation";
import {
  getShoppingHouseholdId,
  getShoppingListForUser,
} from "./shoppingList.access";
import { ShoppingListRepository } from "./shoppingList.repository";
import { SHOPPING_LIST_TYPES } from "./shoppingList.types";
import {
  CreateShoppingListDto,
  ShoppingListQueryDto,
  UpdateShoppingListDto,
  CompleteShoppingListDto,
} from "./shoppingList.validator";

const listSelect: FindOptionsSelect<ShoppingList> = {
  id: true,
  name: true,
  description: true,
  status: true,
  householdId: true,
  totalAmount: true,
  creatorId: true,
  createdAt: true,
  updatedAt: true,
};

@injectable()
export class ShoppingListService extends BaseService<ShoppingList> {
  protected repository: ShoppingListRepository;

  constructor(
    @inject(SHOPPING_LIST_TYPES.ShoppingListRepository)
    repository: ShoppingListRepository,
  ) {
    super();
    this.repository = repository;
  }

  async listForUser(userId: string, query: ShoppingListQueryDto) {
    const manager = DatabaseConfig.manager;
    const householdId = await getShoppingHouseholdId(manager, userId);
    const qb = manager
      .createQueryBuilder(ShoppingList, "list")
      .select([
        "list.id",
        "list.name",
        "list.description",
        "list.status",
        "list.householdId",
        "list.totalAmount",
        "list.creatorId",
        "list.createdAt",
        "list.updatedAt",
      ])
      .where("list.householdId = :householdId", { householdId });
    if (query.keyword) {
      qb.andWhere("list.name ILIKE :keyword", {
        keyword: `%${query.keyword}%`,
      });
    }
    if (query.status)
      qb.andWhere("list.status = :status", { status: query.status });
    const [data, totalRecords] = await qb
      .orderBy("list.createdAt", "DESC")
      .addOrderBy("list.id", "DESC")
      .skip((query.page - 1) * query.size)
      .take(query.size)
      .getManyAndCount();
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

  async getForUser(id: string, userId: string) {
    const manager = DatabaseConfig.manager;
    const list = await getShoppingListForUser(manager, id, userId);
    return manager.findOneOrFail(ShoppingList, {
      where: { id: list.id },
      select: listSelect,
    });
  }

  async createForUser(userId: string, data: CreateShoppingListDto) {
    return withTransaction(async (manager) => {
      const householdId = await getShoppingHouseholdId(manager, userId, true);
      if (householdId !== data.householdId)
        throw new ForbiddenError("Bạn không thuộc hộ gia đình này");
      const list = await manager.save(
        ShoppingList,
        manager.create(ShoppingList, {
          name: data.name,
          description: data.description,
          householdId,
          creatorId: userId,
          note: data.note,
        }),
      );
      return manager.findOneOrFail(ShoppingList, {
        where: { id: list.id },
        select: listSelect,
      });
    });
  }

  async updateForUser(id: string, userId: string, data: UpdateShoppingListDto) {
    return withTransaction(async (manager) => {
      const list = await getShoppingListForUser(manager, id, userId, true);
      if (list.status === ShoppingListStatusEnum.COMPLETED)
        throw new ConflictError("Danh sách đã hoàn thành");
      if (data.status === ShoppingListStatusEnum.COMPLETED) {
        throw new ConflictError(
          "Hãy hoàn thành danh sách bằng chức năng nhập kho",
        );
      }
      await manager.update(ShoppingList, list.id, {
        name: data.name,
        description: data.description,
        status: data.status,
        note: data.note,
        updaterId: userId,
      });
      return manager.findOneOrFail(ShoppingList, {
        where: { id: list.id },
        select: listSelect,
      });
    });
  }

  async deleteForUser(id: string, userId: string): Promise<void> {
    await withTransaction(async (manager) => {
      const list = await getShoppingListForUser(manager, id, userId, true);
      if (list.status === ShoppingListStatusEnum.COMPLETED)
        throw new ConflictError("Danh sách đã hoàn thành");
      const references = await manager
        .createQueryBuilder(FridgeItem, "fridge")
        .withDeleted()
        .innerJoin(
          ShoppingListItem,
          "item",
          "item.id = fridge.shoppingListItemId",
        )
        .where("item.shoppingListId = :id", { id: list.id })
        .getCount();
      if (references > 0)
        throw new ConflictError("Danh sách có món đã nhập kho, không thể xóa");
      await manager.delete(ShoppingList, list.id);
    });
  }

  async completeForUser(
    id: string,
    userId: string,
    data: CompleteShoppingListDto,
  ) {
    return withTransaction(async (manager) => {
      const list = await getShoppingListForUser(manager, id, userId, true);
      if (list.status === ShoppingListStatusEnum.COMPLETED)
        throw new ConflictError("Danh sách đã hoàn thành");
      const items = await manager.find(ShoppingListItem, {
        where: { shoppingListId: list.id },
      });
      if (items.some((item) => !item.isPurchased) && !data.confirmUnpurchased) {
        throw new ConflictError(
          "Danh sách còn món chưa mua, cần xác nhận trước khi hoàn thành",
        );
      }
      const purchased = items.filter((item) => item.isPurchased);
      const batchesByItem = new Map(
        data.items.map((item) => [item.itemId, item.batches]),
      );
      if (
        batchesByItem.size !== data.items.length ||
        purchased.length !== data.items.length ||
        purchased.some((item) => !batchesByItem.has(item.id))
      ) {
        throw new ConflictError(
          "Danh sách món đã thay đổi, hãy tải lại và kiểm tra",
        );
      }
      for (const item of purchased) {
        const batches = batchesByItem.get(item.id)!;
        const total = batches.reduce(
          (sum, batch) => sum.plus(batch.quantity),
          new Decimal(0),
        );
        if (!total.eq(item.quantity))
          throw new ConflictError(
            "Tổng số lượng các lô phải bằng số lượng món",
          );
        const existing = await manager.findOne(FridgeItem, {
          where: { shoppingListItemId: item.id },
          select: { id: true },
          withDeleted: true,
        });
        if (existing)
          throw new ConflictError(
            "Món đã có dữ liệu nhập kho, không thể nhập lại",
          );
        await validateIngredientUnit(manager, item.ingredientId, item.unitId);
        const totalPrice = new Decimal(item.totalPrice);
        let allocated = new Decimal(0);
        let allocatedQuantity = new Decimal(0);
        for (const [index, batch] of batches.entries()) {
          allocatedQuantity = allocatedQuantity.plus(batch.quantity);
          const cumulativePrice =
            index === batches.length - 1
              ? totalPrice
              : totalPrice
                  .times(allocatedQuantity)
                  .div(total)
                  .toDecimalPlaces(2);
          const price = cumulativePrice.minus(allocated);
          allocated = allocated.plus(price);
          await manager.save(
            FridgeItem,
            manager.create(FridgeItem, {
              householdId: list.householdId,
              shoppingListItemId: item.id,
              ingredientId: item.ingredientId,
              unitId: item.unitId,
              quantity: batch.quantity,
              location: batch.location,
              expiryDate: batch.expiryDate
                ? new Date(`${batch.expiryDate}T00:00:00.000Z`)
                : null,
              price: price.toNumber(),
              creatorId: userId,
            }),
          );
        }
      }
      await manager.update(ShoppingList, list.id, {
        status: ShoppingListStatusEnum.COMPLETED,
        updaterId: userId,
      });
      return manager.findOneOrFail(ShoppingList, {
        where: { id: list.id },
        select: listSelect,
      });
    });
  }
}
