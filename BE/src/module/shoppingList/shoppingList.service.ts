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
import {
  InventoryTransactionRefTypeEnum,
  InventoryTransactionTypeEnum,
  ShoppingListStatusEnum,
} from "@/shared/constants/enum";
import { validateIngredientUnit } from "@/module/ingredient/ingredient-unit.validation";
import { appendInventoryTransaction } from "@/module/inventoryTransaction/inventoryTransaction.writer";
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
  shoppingDate: true,
  creatorId: true,
  createdAt: true,
  updatedAt: true,
};
const CostDecimal = Decimal.clone({ precision: 40 });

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
        "list.shoppingDate",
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
    if (query.fromDate)
      qb.andWhere('COALESCE(list."shoppingDate", CAST(list."createdAt" AS date)) >= :fromDate', {
        fromDate: query.fromDate,
      });
    if (query.toDate)
      qb.andWhere('COALESCE(list."shoppingDate", CAST(list."createdAt" AS date)) <= :toDate', {
        toDate: query.toDate,
      });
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
          shoppingDate: data.shoppingDate,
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
        shoppingDate: data.shoppingDate,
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
      const zeroPriceIds = new Set(
        purchased.filter((item) => new CostDecimal(item.totalPrice).isZero()).map((item) => item.id),
      );
      const confirmedZeroPriceIds = new Set(data.confirmedZeroPriceItemIds ?? []);
      if (confirmedZeroPriceIds.size !== zeroPriceIds.size ||
          [...zeroPriceIds].some((itemId) => !confirmedZeroPriceIds.has(itemId))) {
        throw new ConflictError(
          "Các món đã mua có giá 0 đồng cần được xác nhận; nếu danh sách đã thay đổi, hãy tải lại và kiểm tra",
        );
      }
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
        const totalQuantity = batches.reduce(
          (sum, batch) => sum.plus(batch.quantity),
          new CostDecimal(0),
        );
        if (totalQuantity.lt(item.quantity))
          throw new ConflictError(
            "Tổng số lượng các lô không được nhỏ hơn số lượng món",
          );
        const totalPrice = batches.reduce(
          (sum, batch) => sum.plus(batch.price),
          new CostDecimal(0),
        );
        if (!totalPrice.eq(item.totalPrice))
          throw new ConflictError("Tổng tiền các lô phải bằng giá của món");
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
        for (const batch of batches) {
          const price = new CostDecimal(batch.price);
          const fridgeItem = await manager.save(
            FridgeItem,
            manager.create(FridgeItem, {
              householdId: list.householdId,
              shoppingListItemId: item.id,
              ingredientId: item.ingredientId,
              unitId: item.unitId,
              quantity: batch.quantity,
              location: batch.location,
              expiryDate: new Date(`${batch.expiryDate}T00:00:00.000Z`),
              price: batch.price,
              creatorId: userId,
            }),
          );
          await appendInventoryTransaction(manager, {
            item: fridgeItem,
            actorId: userId,
            transactionType: InventoryTransactionTypeEnum.PURCHASE_IN,
            quantityBefore: new Decimal(0),
            quantityDelta: new Decimal(batch.quantity),
            referenceType: InventoryTransactionRefTypeEnum.SHOPPING_LIST,
            referenceId: list.id,
            referenceDetailId: item.id,
            unitCost: price.div(batch.quantity).toFixed(6),
            valueDelta: price.toFixed(2),
          });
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
