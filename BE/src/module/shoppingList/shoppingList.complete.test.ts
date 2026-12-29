import "reflect-metadata";
import { beforeEach, describe, expect, it, jest } from "@jest/globals";
import { EntityManager } from "typeorm";
import { FridgeItem } from "@/database/models/FridgeItem";
import { InventoryTransaction } from "@/database/models/InventoryTransaction";
import { ShoppingList } from "@/database/models/ShoppingList";
import {
  InventoryTransactionRefTypeEnum,
  InventoryTransactionTypeEnum,
  ShoppingListStatusEnum,
  StorageLocationEnum,
} from "@/shared/constants/enum";
import { withTransaction } from "@/shared/base/TransactionManager";
import { validateIngredientUnit } from "@/module/ingredient/ingredient-unit.validation";
import { getShoppingListForUser } from "./shoppingList.access";
import { ShoppingListRepository } from "./shoppingList.repository";
import { ShoppingListService } from "./shoppingList.service";
import { CompleteShoppingListSchema } from "./shoppingList.validator";

jest.mock("@/shared/base/TransactionManager", () => ({ withTransaction: jest.fn() }));
jest.mock("@/shared/base/BaseService", () => ({ BaseService: class {} }));
jest.mock("@/config/database", () => ({ __esModule: true, default: {} }));
jest.mock("@/module/ingredient/ingredient-unit.validation", () => ({ validateIngredientUnit: jest.fn() }));
jest.mock("./shoppingList.access", () => ({ getShoppingListForUser: jest.fn(), getShoppingHouseholdId: jest.fn() }));

describe("ShoppingList completion", () => {
  const list = { id: "list", householdId: "household", status: ShoppingListStatusEnum.OPEN };
  const item = {
    id: "item", ingredientId: "ingredient", unitId: "unit", quantity: 2,
    totalPrice: 0.01, isPurchased: true,
  };
  const manager = {
    find: jest.fn<() => Promise<object[]>>(),
    findOne: jest.fn<() => Promise<object | null>>(),
    create: jest.fn((_entity: unknown, data: object) => data),
    save: jest.fn(async (entity: unknown, data: object) =>
      entity === FridgeItem ? { ...data, id: `batch-${manager.save.mock.calls.length}` } : data,
    ),
    update: jest.fn(async (_entity: unknown, _id: string, _data: object) => undefined),
    findOneOrFail: jest.fn(async () => ({ ...list, status: ShoppingListStatusEnum.COMPLETED })),
  };
  const service = new ShoppingListService({} as ShoppingListRepository);
  const batches = [
    { quantity: 1, price: 0.01, location: StorageLocationEnum.FRIDGE, expiryDate: "2027-01-01" },
    { quantity: 1, price: 0, location: StorageLocationEnum.FREEZER, expiryDate: "2027-01-01" },
  ];
  const freeBatches = batches.map((batch) => ({ ...batch, price: 0 }));

  beforeEach(() => {
    jest.clearAllMocks();
    jest.mocked(withTransaction).mockImplementation(async (callback) =>
      callback(manager as unknown as EntityManager),
    );
    jest.mocked(getShoppingListForUser).mockResolvedValue(list as ShoppingList);
    jest.mocked(validateIngredientUnit).mockResolvedValue();
    manager.find.mockResolvedValue([item]);
    manager.findOne.mockResolvedValue(null);
  });

  it("accepts and removes the creatorId injected by authorization", () => {
    const parsed = CompleteShoppingListSchema.parse({
      creatorId: "5c28a315-4739-4c7d-b879-1978989e1d3d",
      confirmUnpurchased: false,
      items: [],
    });
    expect(parsed).toEqual({ confirmUnpurchased: false, items: [] });
    expect(CompleteShoppingListSchema.safeParse({
      confirmUnpurchased: false,
      items: [],
      unexpected: true,
    }).success).toBe(false);
  });

  it("creates batches with their own prices before completing", async () => {
    await service.completeForUser("list", "user", {
      confirmUnpurchased: false, items: [{ itemId: "item", batches }],
    });
    expect(getShoppingListForUser).toHaveBeenCalledWith(manager as unknown as EntityManager, "list", "user", true);
    expect(manager.save).toHaveBeenCalledTimes(4);
    expect(manager.save).toHaveBeenNthCalledWith(1, FridgeItem, expect.objectContaining({ householdId: "household", quantity: 1, price: 0.01, creatorId: "user" }));
    expect(manager.save).toHaveBeenNthCalledWith(2, InventoryTransaction, expect.objectContaining({
      fridgeItemId: "batch-1",
      transactionType: InventoryTransactionTypeEnum.PURCHASE_IN,
      quantityBefore: "0.00", quantityDelta: "1.00", quantityAfter: "1.00",
      unitCost: "0.010000", valueDelta: "0.01",
      referenceType: InventoryTransactionRefTypeEnum.SHOPPING_LIST,
      referenceId: "list", referenceDetailId: "item", actorId: "user", creatorId: "user",
    }));
    expect(manager.save).toHaveBeenNthCalledWith(3, FridgeItem, expect.objectContaining({ householdId: "household", quantity: 1, price: 0 }));
    expect(manager.save).toHaveBeenNthCalledWith(4, InventoryTransaction, expect.objectContaining({
      fridgeItemId: "batch-3", unitCost: "0.000000", valueDelta: "0.00",
    }));
    expect(manager.update).toHaveBeenCalledWith(ShoppingList, "list", expect.objectContaining({ status: ShoppingListStatusEnum.COMPLETED }));
  });

  it("keeps each tray price and accepts more than the planned quantity", async () => {
    manager.find.mockResolvedValue([{ ...item, quantity: 1, totalPrice: "150000.00" }]);
    await service.completeForUser("list", "user", {
      confirmUnpurchased: false,
      items: [{
        itemId: "item",
        batches: [
          { ...batches[0], quantity: 0.52, price: 80000 },
          { ...batches[1], quantity: 0.53, price: 70000 },
        ],
      }],
    });
    expect(manager.save).toHaveBeenCalledWith(FridgeItem, expect.objectContaining({ quantity: 0.52, price: 80000 }));
    expect(manager.save).toHaveBeenCalledWith(FridgeItem, expect.objectContaining({ quantity: 0.53, price: 70000 }));
    expect(manager.save).toHaveBeenCalledWith(InventoryTransaction, expect.objectContaining({ valueDelta: "70000.00" }));
  });

  it("rejects batch prices that do not add up to the item price", async () => {
    for (const price of [0, 0.02]) {
      await expect(service.completeForUser("list", "user", {
        confirmUnpurchased: false,
        items: [{ itemId: "item", batches: [{ ...batches[0], quantity: 2, price }] }],
      })).rejects.toThrow("Tổng tiền");
    }
    expect(manager.save).not.toHaveBeenCalled();
    expect(manager.update).not.toHaveBeenCalled();
  });

  it("rounds the batch unit cost to six decimal places", async () => {
    manager.find.mockResolvedValue([{ ...item, quantity: 3 }]);
    await service.completeForUser("list", "user", {
      confirmUnpurchased: false, items: [{ itemId: "item", batches: [{ ...batches[0], quantity: 3 }] }],
    });
    expect(manager.save).toHaveBeenCalledWith(InventoryTransaction, expect.objectContaining({
      unitCost: "0.003333", valueDelta: "0.01",
    }));
  });

  it("uses sufficient precision for the largest supported price per unit", async () => {
    manager.find.mockResolvedValue([{ ...item, quantity: 0.01, totalPrice: "9999999999999.99" }]);
    await service.completeForUser("list", "user", {
      confirmUnpurchased: false,
      items: [{ itemId: "item", batches: [{ ...batches[0], quantity: 0.01, price: 9999999999999.99 }] }],
    });
    expect(manager.save).toHaveBeenCalledWith(InventoryTransaction, expect.objectContaining({
      unitCost: "999999999999999.000000", valueDelta: "9999999999999.99",
    }));
  });

  it("does not complete the list when writing the ledger fails", async () => {
    manager.save.mockImplementationOnce(async (_entity, data) => ({ ...data, id: "batch-1" }))
      .mockRejectedValueOnce(new Error("ledger unavailable"));
    await expect(service.completeForUser("list", "user", {
      confirmUnpurchased: false, items: [{ itemId: "item", batches }],
    })).rejects.toThrow("ledger unavailable");
    expect(manager.update).not.toHaveBeenCalled();
  });

  it("rejects completion without confirmation when items remain unpurchased", async () => {
    manager.find.mockResolvedValue([item, { ...item, id: "other", isPurchased: false }]);
    await expect(service.completeForUser("list", "user", {
      confirmUnpurchased: false, items: [{ itemId: "item", batches }],
    })).rejects.toMatchObject({ statusCode: 409 });
    expect(manager.save).not.toHaveBeenCalled();
  });

  it("requires explicit confirmation of each purchased item with zero price", async () => {
    manager.find.mockResolvedValue([{ ...item, totalPrice: 0 }]);
    await expect(service.completeForUser("list", "user", {
      confirmUnpurchased: false, items: [{ itemId: "item", batches: freeBatches }],
    })).rejects.toThrow("giá 0 đồng");
    expect(manager.save).not.toHaveBeenCalled();
    await service.completeForUser("list", "user", {
      confirmUnpurchased: false, confirmedZeroPriceItemIds: ["item"], items: [{ itemId: "item", batches: freeBatches }],
    });
    expect(manager.update).toHaveBeenCalledWith(ShoppingList, "list",
      expect.objectContaining({ status: ShoppingListStatusEnum.COMPLETED }));
    expect(manager.save).toHaveBeenCalledWith(InventoryTransaction, expect.objectContaining({ valueDelta: "0.00" }));
  });

  it("rejects stale zero-price confirmations without writing", async () => {
    manager.find.mockResolvedValue([
      { ...item, totalPrice: 0 },
      { ...item, id: "other", totalPrice: "0.00" },
    ]);
    await expect(service.completeForUser("list", "user", {
      confirmUnpurchased: false, confirmedZeroPriceItemIds: ["item"],
      items: [{ itemId: "item", batches }, { itemId: "other", batches }],
    })).rejects.toThrow("giá 0 đồng");
    expect(manager.save).not.toHaveBeenCalled();
    manager.find.mockResolvedValue([item]);
    await expect(service.completeForUser("list", "user", {
      confirmUnpurchased: false, confirmedZeroPriceItemIds: ["item"], items: [{ itemId: "item", batches }],
    })).rejects.toThrow("giá 0 đồng");
    expect(manager.save).not.toHaveBeenCalled();
  });

  it("does not require a price confirmation for unpurchased items", async () => {
    manager.find.mockResolvedValue([item, { ...item, id: "other", totalPrice: 0, isPurchased: false }]);
    await service.completeForUser("list", "user", {
      confirmUnpurchased: true, items: [{ itemId: "item", batches }],
    });
    expect(manager.update).toHaveBeenCalledWith(ShoppingList, "list",
      expect.objectContaining({ status: ShoppingListStatusEnum.COMPLETED }));
  });

  it("requires an expiry date for every batch", () => {
    const id = "5c28a315-4739-4c7d-b879-1978989e1d3d";
    const parse = (expiryDate?: string | null) => CompleteShoppingListSchema.safeParse({
      confirmUnpurchased: false,
      items: [{ itemId: id, batches: [{ quantity: 1, price: 1, location: StorageLocationEnum.FRIDGE, expiryDate }] }],
    }).success;
    expect([parse("2027-01-01"), parse(null), parse(undefined), parse("")]).toEqual([true, false, false, false]);
  });

  it("rejects duplicate zero-price confirmation IDs", () => {
    const id = "5c28a315-4739-4c7d-b879-1978989e1d3d";
    expect(CompleteShoppingListSchema.safeParse({
      confirmUnpurchased: false, confirmedZeroPriceItemIds: [id, id], items: [],
    }).success).toBe(false);
  });

  it("rejects a batch total below the purchased quantity", async () => {
    await expect(service.completeForUser("list", "user", {
      confirmUnpurchased: true, items: [{ itemId: "item", batches: [batches[0]] }],
    })).rejects.toMatchObject({ statusCode: 409 });
    expect(manager.update).not.toHaveBeenCalled();
    expect(manager.save).not.toHaveBeenCalled();
  });

  it("rejects already imported items", async () => {
    manager.findOne.mockResolvedValue({ id: "existing-batch" });
    await expect(service.completeForUser("list", "user", {
      confirmUnpurchased: true, items: [{ itemId: "item", batches }],
    })).rejects.toMatchObject({ statusCode: 409 });
    expect(manager.save).not.toHaveBeenCalled();
  });

  it("does not write when household access is denied", async () => {
    jest.mocked(getShoppingListForUser).mockRejectedValue(new Error("Forbidden"));
    await expect(service.completeForUser("list", "user", {
      confirmUnpurchased: true, items: [{ itemId: "item", batches }],
    })).rejects.toThrow("Forbidden");
    expect(manager.find).not.toHaveBeenCalled();
    expect(manager.save).not.toHaveBeenCalled();
  });

  it("rejects a repeated completion", async () => {
    jest.mocked(getShoppingListForUser).mockResolvedValue({ ...list, status: ShoppingListStatusEnum.COMPLETED } as ShoppingList);
    await expect(service.completeForUser("list", "user", {
      confirmUnpurchased: true, items: [{ itemId: "item", batches }],
    })).rejects.toMatchObject({ statusCode: 409 });
    expect(manager.save).not.toHaveBeenCalled();
  });
});
