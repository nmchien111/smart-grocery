import "reflect-metadata";
import { afterAll, beforeAll, beforeEach, describe, expect, it, jest } from "@jest/globals";
import express, { ErrorRequestHandler } from "express";
import { AddressInfo } from "net";
import { Server } from "http";
import { EntityManager } from "typeorm";
import DatabaseConfig from "@/config/database";
import { FridgeItem } from "@/database/models/FridgeItem";
import { InventoryTransaction } from "@/database/models/InventoryTransaction";
import { getShoppingHouseholdId } from "@/module/shoppingList/shoppingList.access";
import {
  FridgeItemStatusEnum,
  InventoryTransactionRefTypeEnum,
  InventoryTransactionTypeEnum,
  InventoryWasteReasonEnum,
} from "@/shared/constants/enum";
import { AppError, ForbiddenError } from "@/shared/types/errors";
import { FridgeItemController } from "./fridgeItem.controller";
import { FridgeItemRepository } from "./fridgeItem.repository";
import { FridgeItemRouter } from "./fridgeItem.route";
import { FridgeItemService } from "./fridgeItem.service";
import { ConsumeFridgeItemSchema } from "./fridgeItem.validator";

jest.mock("@/config/database", () => ({
  __esModule: true,
  default: { manager: { transaction: jest.fn() } },
}));
jest.mock("@/module/shoppingList/shoppingList.access", () => ({
  getShoppingHouseholdId: jest.fn(),
  getShoppingUserId: jest.fn(() => "user-1"),
}));
jest.mock("@/shared/utils/repositoryFactory", () => ({ RepositoryFactory: {} }));

describe("fridge item stock movements", () => {
  const service = new FridgeItemService({} as FridgeItemRepository);
  const findOne = jest.fn<(...args: unknown[]) => Promise<FridgeItem | null>>();
  const find = jest.fn<(...args: unknown[]) => Promise<InventoryTransaction[]>>();
  const create = jest.fn<(...args: unknown[]) => InventoryTransaction>();
  const save = jest.fn<(...args: unknown[]) => Promise<FridgeItem | InventoryTransaction>>();
  const manager = { find, findOne, create, save } as unknown as EntityManager;

  const batch = () => Object.assign(new FridgeItem(), {
    id: "batch-1",
    householdId: "household-1",
    ingredientId: "ingredient-1",
    unitId: "unit-1",
    quantity: 2.5,
    status: FridgeItemStatusEnum.AVAILABLE,
    expiryDate: new Date("2099-01-01"),
  });
  const purchase = (quantity: string, value: string | null) =>
    Object.assign(new InventoryTransaction(), {
      householdId: "household-1",
      fridgeItemId: "batch-1",
      ingredientId: "ingredient-1",
      unitId: "unit-1",
      transactionType: InventoryTransactionTypeEnum.PURCHASE_IN,
      quantityBefore: "0.00",
      quantityDelta: quantity,
      quantityAfter: quantity,
      valueDelta: value,
    });

  beforeEach(() => {
    jest.clearAllMocks();
    jest.mocked(getShoppingHouseholdId).mockResolvedValue("household-1");
    jest.mocked(DatabaseConfig.manager.transaction).mockImplementation(
      async (work) => {
        if (typeof work !== "function") throw new Error("Unexpected isolation level");
        return work(manager);
      },
    );
    findOne.mockResolvedValue(batch());
    find.mockResolvedValue([]);
    create.mockImplementation((_entity, values) => Object.assign(new InventoryTransaction(), values));
    save.mockImplementation(async (_entity, value) => value as FridgeItem | InventoryTransaction);
  });

  it("uses the batch purchase value to price consumption within the same transaction", async () => {
    find.mockResolvedValue([purchase("2.50", "75.00")]);
    await service.consume("batch-1", "user-1", 0.5);
    expect(find).toHaveBeenCalledWith(InventoryTransaction, {
      where: {
        householdId: "household-1",
        fridgeItemId: "batch-1",
        transactionType: InventoryTransactionTypeEnum.PURCHASE_IN,
      },
      take: 2,
    });
    expect(save).toHaveBeenCalledWith(InventoryTransaction, expect.objectContaining({
      transactionType: InventoryTransactionTypeEnum.COOK_OUT,
      unitCost: "30.000000",
      valueDelta: "-15.00",
    }));
  });

  it("preserves the batch value across mixed consumption and waste with rounding", async () => {
    findOne.mockResolvedValue(Object.assign(batch(), { quantity: 3 }));
    find.mockResolvedValue([purchase("3.00", "100000.00")]);

    await service.consume("batch-1", "user-1", 1);
    await service.recordWaste("batch-1", "user-1", {
      quantity: 1, reason: InventoryWasteReasonEnum.SPOILED,
    });
    await service.consume("batch-1", "user-1", 1);

    const transactions = save.mock.calls
      .filter(([entity]) => entity === InventoryTransaction)
      .map(([, value]) => value as InventoryTransaction);
    expect(transactions.map(({ transactionType, valueDelta, unitCost }) =>
      [transactionType, valueDelta, unitCost],
    )).toEqual([
      [InventoryTransactionTypeEnum.COOK_OUT, "-33333.33", "33333.333333"],
      [InventoryTransactionTypeEnum.WASTE, "-33333.34", "33333.333333"],
      [InventoryTransactionTypeEnum.COOK_OUT, "-33333.33", "33333.333333"],
    ]);
  });

  it("preserves small amounts and distinguishes a free batch from an unknown price", async () => {
    findOne.mockResolvedValue(Object.assign(batch(), { quantity: 2 }));
    find.mockResolvedValue([purchase("2.00", "0.01")]);
    await service.consume("batch-1", "user-1", 1);
    const wasted = await service.recordWaste("batch-1", "user-1", {
      quantity: 1, reason: InventoryWasteReasonEnum.OTHER,
    });
    expect(save).toHaveBeenCalledWith(InventoryTransaction, expect.objectContaining({
      transactionType: InventoryTransactionTypeEnum.COOK_OUT, valueDelta: "0.00",
    }));
    expect(wasted.transaction).toMatchObject({ unitCost: "0.005000", valueDelta: "-0.01" });

    findOne.mockResolvedValue(batch());
    find.mockResolvedValue([purchase("2.50", "0.00")]);
    await service.consume("batch-1", "user-1", 1);
    expect(save).toHaveBeenLastCalledWith(InventoryTransaction, expect.objectContaining({
      unitCost: "0.000000", valueDelta: "0.00",
    }));
  });

  it("keeps the cost unknown when an original purchase has no value", async () => {
    find.mockResolvedValue([purchase("2.50", null)]);
    const result = await service.recordWaste("batch-1", "user-1", {
      quantity: 1, reason: InventoryWasteReasonEnum.OTHER,
    });
    expect(result.transaction).toMatchObject({ unitCost: null, valueDelta: null });
  });

  it("rejects ambiguous or inconsistent purchase records without changing the batch", async () => {
    const valid = purchase("2.50", "75.00");
    const mismatchedUnit = Object.assign(purchase("2.50", "75.00"), { unitId: "other-unit" });
    const insufficientOriginalQuantity = purchase("2.00", "75.00");
    for (const purchases of [[valid, valid], [mismatchedUnit], [insufficientOriginalQuantity]]) {
      find.mockResolvedValueOnce(purchases);
      await expect(service.consume("batch-1", "user-1", 1)).rejects.toMatchObject({ statusCode: 409 });
    }
    expect(save).not.toHaveBeenCalled();
  });

  it("propagates purchase lookup failures without writing stock changes", async () => {
    find.mockRejectedValueOnce(new Error("ledger unavailable"));
    await expect(service.consume("batch-1", "user-1", 1)).rejects.toThrow("ledger unavailable");
    expect(save).not.toHaveBeenCalled();
  });

  it("records exact consumption with the locked household and batch", async () => {
    const result = await service.consume("batch-1", "user-1", 0.3);
    expect(getShoppingHouseholdId).toHaveBeenCalledWith(manager, "user-1", true);
    expect(findOne).toHaveBeenCalledWith(FridgeItem, {
      where: { id: "batch-1", householdId: "household-1" },
      lock: { mode: "pessimistic_write" },
    });
    expect(result).toMatchObject({ quantity: 2.2, status: FridgeItemStatusEnum.AVAILABLE, updaterId: "user-1" });
    expect(save).toHaveBeenCalledWith(InventoryTransaction, expect.objectContaining({
      householdId: "household-1", fridgeItemId: "batch-1", ingredientId: "ingredient-1", unitId: "unit-1",
      transactionType: InventoryTransactionTypeEnum.COOK_OUT, wasteReason: null,
      quantityBefore: "2.50", quantityDelta: "-0.30", quantityAfter: "2.20",
      referenceType: InventoryTransactionRefTypeEnum.COOK,
      referenceId: null, referenceDetailId: null,
      actorId: "user-1", creatorId: "user-1", unitCost: null, valueDelta: null,
    }));
  });

  it("does not consume inaccessible or unavailable batches", async () => {
    jest.mocked(getShoppingHouseholdId).mockRejectedValueOnce(new ForbiddenError());
    await expect(service.consume("batch-1", "user-1", 1)).rejects.toMatchObject({ statusCode: 403 });
    findOne.mockResolvedValueOnce(null);
    await expect(service.consume("other-batch", "user-1", 1)).rejects.toMatchObject({ statusCode: 404 });
    findOne.mockResolvedValueOnce(Object.assign(batch(), { status: FridgeItemStatusEnum.DISCARDED }));
    await expect(service.consume("batch-1", "user-1", 1)).rejects.toMatchObject({ statusCode: 400 });
    expect(save).not.toHaveBeenCalled();
  });

  it("marks the batch consumed when all stock is used", async () => {
    const result = await service.consume("batch-1", "user-1", 2.5);
    expect(result).toMatchObject({ quantity: 0, status: FridgeItemStatusEnum.CONSUMED });
  });

  it("allows partial consumption of an expired batch", async () => {
    findOne.mockResolvedValue(Object.assign(batch(), { status: FridgeItemStatusEnum.EXPIRED }));
    const result = await service.consume("batch-1", "user-1", 0.5);
    expect(result).toMatchObject({ quantity: 2, status: FridgeItemStatusEnum.EXPIRED });
  });

  it("accepts coerced two-decimal quantities but rejects excess precision and range", () => {
    expect(ConsumeFridgeItemSchema.parse({ quantity: "0.01" })).toEqual({ quantity: 0.01 });
    for (const quantity of [0.001, 100000000, Infinity]) {
      expect(ConsumeFridgeItemSchema.safeParse({ quantity }).success).toBe(false);
    }
  });

  it("rejects invalid consumption and propagates ledger failures", async () => {
    for (const quantity of [0, -1, 0.001, 3]) {
      await expect(service.consume("batch-1", "user-1", quantity)).rejects.toBeInstanceOf(AppError);
    }
    expect(save).not.toHaveBeenCalled();
    save.mockImplementation(async (entity, value) => {
      if (entity === InventoryTransaction) throw new Error("ledger unavailable");
      return value as FridgeItem;
    });
    await expect(service.consume("batch-1", "user-1", 1)).rejects.toThrow("ledger unavailable");
    expect(DatabaseConfig.manager.transaction).toHaveBeenCalled();
  });

  it("records partial waste before expiration using the same transaction manager", async () => {
    const result = await service.recordWaste("batch-1", "user-1", {
      quantity: 0.3,
      reason: InventoryWasteReasonEnum.EXPIRED,
      note: "kiểm tra",
    });

    expect(getShoppingHouseholdId).toHaveBeenCalledWith(manager, "user-1", true);
    expect(findOne).toHaveBeenCalledWith(FridgeItem, {
      where: { id: "batch-1", householdId: "household-1" },
      lock: { mode: "pessimistic_write" },
    });
    expect(result.item).toMatchObject({ quantity: 2.2, status: FridgeItemStatusEnum.AVAILABLE });
    expect(result.transaction).toMatchObject({
      householdId: "household-1",
      fridgeItemId: "batch-1",
      ingredientId: "ingredient-1",
      unitId: "unit-1",
      transactionType: InventoryTransactionTypeEnum.WASTE,
      wasteReason: InventoryWasteReasonEnum.EXPIRED,
      quantityBefore: "2.50",
      quantityDelta: "-0.30",
      quantityAfter: "2.20",
      actorId: "user-1",
      unitCost: null,
      valueDelta: null,
      note: "kiểm tra",
    });
    expect(save).toHaveBeenCalledTimes(2);
  });

  it("marks the batch discarded only when all remaining stock is wasted", async () => {
    const result = await service.recordWaste("batch-1", "user-1", {
      quantity: 2.5,
      reason: InventoryWasteReasonEnum.SPOILED,
    });
    expect(result.item).toMatchObject({ quantity: 0, status: FridgeItemStatusEnum.DISCARDED });
    expect(result.transaction.quantityAfter).toBe("0.00");
  });

  it("preserves expired status for a partly wasted expired batch", async () => {
    findOne.mockResolvedValue(Object.assign(batch(), { status: FridgeItemStatusEnum.EXPIRED }));
    const result = await service.recordWaste("batch-1", "user-1", {
      quantity: 0.5,
      reason: InventoryWasteReasonEnum.SPOILED,
    });
    expect(result.item).toMatchObject({ quantity: 2, status: FridgeItemStatusEnum.EXPIRED });
  });

  it("rejects invalid quantities, missing reasons and inaccessible stock", async () => {
    for (const quantity of [0, -1, 0.001, 3]) {
      await expect(service.recordWaste("batch-1", "user-1", {
        quantity, reason: InventoryWasteReasonEnum.OTHER,
      })).rejects.toBeInstanceOf(AppError);
    }
    await expect(service.recordWaste("batch-1", "user-1", {
      quantity: 1, reason: "" as InventoryWasteReasonEnum,
    })).rejects.toBeInstanceOf(AppError);
    findOne.mockResolvedValueOnce(null);
    await expect(service.recordWaste("other-batch", "user-1", {
      quantity: 1, reason: InventoryWasteReasonEnum.OTHER,
    })).rejects.toMatchObject({ statusCode: 404 });
    jest.mocked(getShoppingHouseholdId).mockRejectedValueOnce(new ForbiddenError());
    await expect(service.recordWaste("batch-1", "user-1", {
      quantity: 1, reason: InventoryWasteReasonEnum.OTHER,
    })).rejects.toMatchObject({ statusCode: 403 });
    findOne.mockResolvedValueOnce(Object.assign(batch(), { status: FridgeItemStatusEnum.DISCARDED }));
    await expect(service.recordWaste("batch-1", "user-1", {
      quantity: 1, reason: InventoryWasteReasonEnum.OTHER,
    })).rejects.toMatchObject({ statusCode: 400 });
    expect(save).not.toHaveBeenCalled();
  });

  it("propagates a ledger failure from within the database transaction", async () => {
    save.mockImplementation(async (entity, value) => {
      if (entity === InventoryTransaction) throw new Error("ledger unavailable");
      return value as FridgeItem;
    });
    await expect(service.recordWaste("batch-1", "user-1", {
      quantity: 1, reason: InventoryWasteReasonEnum.SPILLED,
    })).rejects.toThrow("ledger unavailable");
    expect(DatabaseConfig.manager.transaction).toHaveBeenCalledTimes(1);
    expect(save).toHaveBeenCalledTimes(2);
  });
});

describe("waste endpoint", () => {
  const service = new FridgeItemService({} as FridgeItemRepository);
  const recordWaste = jest.spyOn(service, "recordWaste");
  const id = "00000000-0000-4000-8000-000000000001";
  let server: Server;
  let url: string;

  beforeAll(async () => {
    const app = express();
    app.use(express.json());
    app.use((req, _res, next) => {
      req.user = { userId: "user-1", username: "test" };
      Object.assign(req, { permissions: { fridgeItem: req.get("X-Test-No-Permission") ? [] : ["update"] } });
      next();
    });
    app.use("/fridge-item", new FridgeItemRouter(new FridgeItemController(service)).getRouter());
    const handleError: ErrorRequestHandler = (err, _req, res, _next) => {
      res.status(err instanceof AppError ? err.statusCode : 500).json({ success: false });
    };
    app.use(handleError);
    server = app.listen(0, "127.0.0.1");
    await new Promise<void>((resolve) => server.once("listening", resolve));
    url = `http://127.0.0.1:${(server.address() as AddressInfo).port}/fridge-item/${id}/waste`;
  });

  afterAll(async () => {
    recordWaste.mockRestore();
    await new Promise<void>((resolve, reject) => server.close((error) => error ? reject(error) : resolve()));
  });

  it("validates and forwards the authenticated request", async () => {
    recordWaste.mockResolvedValue({
      item: Object.assign(new FridgeItem(), { id }),
      transaction: Object.assign(new InventoryTransaction(), {
        id: "transaction-1", transactionType: InventoryTransactionTypeEnum.WASTE,
        wasteReason: InventoryWasteReasonEnum.SPOILED, quantityBefore: "1.00",
        quantityDelta: "-0.25", quantityAfter: "0.75", unitId: "unit-1",
        unitCost: "30.000000", valueDelta: "-7.50",
      }),
    });
    const post = (body: object) => fetch(url, {
      method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body),
    });
    const response = await post({ quantity: 0.25, reason: "spoiled", note: " bị hỏng " });
    expect(response.status).toBe(200);
    expect(recordWaste).toHaveBeenCalledWith(id, "user-1", {
      quantity: 0.25, reason: InventoryWasteReasonEnum.SPOILED, note: "bị hỏng",
    });
    const body = await response.json() as {
      data: { transaction: { wasteReason: string; unitCost: string | null; valueDelta: string | null } };
    };
    expect(body.data.transaction).toMatchObject({
      wasteReason: "spoiled", unitCost: "30.000000", valueDelta: "-7.50",
    });
    expect((await post({ quantity: 0.001, reason: "spoiled" })).status).toBe(400);
    expect((await post({ quantity: 1 })).status).toBe(400);
    expect(recordWaste).toHaveBeenCalledTimes(1);
  });

  it("requires fridge update permission", async () => {
    recordWaste.mockClear();
    const response = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json", "X-Test-No-Permission": "1" },
      body: JSON.stringify({ quantity: 1, reason: "spoiled" }),
    });
    expect(response.status).toBe(401);
    expect(recordWaste).not.toHaveBeenCalled();
  });
});
