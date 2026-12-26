import "reflect-metadata";
import { beforeEach, describe, expect, it, jest } from "@jest/globals";
import { EntityManager } from "typeorm";
import { FridgeItem } from "@/database/models/FridgeItem";
import { ShoppingList } from "@/database/models/ShoppingList";
import { ShoppingListStatusEnum, StorageLocationEnum } from "@/shared/constants/enum";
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
    save: jest.fn(async (_entity: unknown, data: object) => data),
    update: jest.fn(async (_entity: unknown, _id: string, _data: object) => undefined),
    findOneOrFail: jest.fn(async () => ({ ...list, status: ShoppingListStatusEnum.COMPLETED })),
  };
  const service = new ShoppingListService({} as ShoppingListRepository);
  const batches = [
    { quantity: 1, location: StorageLocationEnum.FRIDGE, expiryDate: null },
    { quantity: 1, location: StorageLocationEnum.FREEZER, expiryDate: "2027-01-01" },
  ];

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

  it("creates batches and allocates price exactly before completing", async () => {
    await service.completeForUser("list", "user", {
      confirmUnpurchased: false, items: [{ itemId: "item", batches }],
    });
    expect(getShoppingListForUser).toHaveBeenCalledWith(manager as unknown as EntityManager, "list", "user", true);
    expect(manager.save).toHaveBeenCalledTimes(2);
    expect(manager.save).toHaveBeenNthCalledWith(1, FridgeItem, expect.objectContaining({ householdId: "household", quantity: 1, price: 0.01, creatorId: "user" }));
    expect(manager.save).toHaveBeenNthCalledWith(2, FridgeItem, expect.objectContaining({ householdId: "household", quantity: 1, price: 0 }));
    expect(manager.update).toHaveBeenCalledWith(ShoppingList, "list", expect.objectContaining({ status: ShoppingListStatusEnum.COMPLETED }));
  });

  it("rejects completion without confirmation when items remain unpurchased", async () => {
    manager.find.mockResolvedValue([item, { ...item, id: "other", isPurchased: false }]);
    await expect(service.completeForUser("list", "user", {
      confirmUnpurchased: false, items: [{ itemId: "item", batches }],
    })).rejects.toMatchObject({ statusCode: 409 });
    expect(manager.save).not.toHaveBeenCalled();
  });

  it("rejects a batch total that differs from the purchased quantity", async () => {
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
