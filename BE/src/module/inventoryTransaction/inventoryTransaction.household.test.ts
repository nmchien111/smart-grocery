import "reflect-metadata";
import { afterAll, beforeAll, describe, expect, it, jest } from "@jest/globals";
import express, { ErrorRequestHandler } from "express";
import { Server } from "http";
import { AddressInfo } from "net";
import { DataSource, EntitySchema } from "typeorm";
import { InventoryTransaction } from "@/database/models/InventoryTransaction";
import { getShoppingHouseholdId } from "@/module/shoppingList/shoppingList.access";
import { InventoryTransactionTypeEnum } from "@/shared/constants/enum";
import { ForbiddenError } from "@/shared/types/errors";
import { InventoryTransactionController } from "./inventoryTransaction.controller";
import { InventoryTransactionRepository } from "./inventoryTransaction.repository";
import { InventoryTransactionRouter } from "./inventoryTransaction.route";
import { InventoryTransactionService } from "./inventoryTransaction.service";

jest.mock("@/config/database", () => ({
  __esModule: true,
  default: { manager: {}, getRepository: jest.fn() },
}));
jest.mock("@/shared/utils/repositoryFactory", () => ({ RepositoryFactory: {} }));
jest.mock("@/module/shoppingList/shoppingList.access", () => ({
  getShoppingHouseholdId: jest.fn(),
  getShoppingUserId: jest.fn((req: express.Request) => req.header("x-test-user") || "user-a"),
}));
jest.mock("@/shared/middleware/permission.middleware", () => ({
  permissionMiddleware: () => (_req: express.Request, _res: express.Response, next: express.NextFunction) => next(),
}));

describe("inventory transaction household access", () => {
  let source: DataSource;
  let server: Server;
  let url: string;
  let repository: InventoryTransactionRepository;
  const firstId = "00000000-0000-4000-8000-000000000001";
  const secondId = "00000000-0000-4000-8000-000000000002";
  const otherId = "00000000-0000-4000-8000-000000000003";

  beforeAll(async () => {
    const namedEntity = (name: string, extraColumns = {}) => new EntitySchema({
      name,
      columns: {
        id: { type: "varchar", primary: true },
        name: { type: "varchar" },
        ...extraColumns,
      },
    });
    const transaction = new EntitySchema<InventoryTransaction>({
      name: "TestInventoryTransaction",
      target: InventoryTransaction,
      columns: {
        id: { type: "varchar", primary: true },
        householdId: { type: "varchar" },
        fridgeItemId: { type: "varchar" },
        ingredientId: { type: "varchar" },
        unitId: { type: "varchar" },
        transactionType: { type: "varchar" },
        wasteReason: { type: "varchar", nullable: true },
        quantityBefore: { type: "varchar" },
        quantityDelta: { type: "varchar" },
        quantityAfter: { type: "varchar" },
        unitCost: { type: "varchar", nullable: true },
        valueDelta: { type: "varchar", nullable: true },
        referenceType: { type: "varchar", nullable: true },
        referenceId: { type: "varchar", nullable: true },
        referenceDetailId: { type: "varchar", nullable: true },
        actorId: { type: "varchar", nullable: true },
        note: { type: "text", nullable: true },
        createdAt: { type: "datetime" },
        updatedAt: { type: "datetime", nullable: true },
        deletedAt: { type: "datetime", nullable: true, deleteDate: true },
      },
      relations: {
        ingredient: { type: "many-to-one", target: "TestIngredient", joinColumn: { name: "ingredientId" } },
        unit: { type: "many-to-one", target: "TestUnit", joinColumn: { name: "unitId" } },
        actor: { type: "many-to-one", target: "TestActor", joinColumn: { name: "actorId" } },
      },
    });
    source = new DataSource({
      type: "sqlite",
      database: ":memory:",
      synchronize: true,
      entities: [
        namedEntity("TestIngredient"),
        namedEntity("TestUnit"),
        namedEntity("TestActor", { email: { type: "varchar" } }),
        transaction,
      ],
    });
    await source.initialize();
    await source.manager.insert("TestIngredient", { id: "ingredient", name: "Cà rốt" });
    await source.manager.insert("TestUnit", { id: "unit", name: "kg" });
    await source.manager.insert("TestActor", { id: "actor", name: "Thành viên", email: "private@example.test" });
    const common = {
      fridgeItemId: "batch",
      ingredientId: "ingredient",
      unitId: "unit",
      actorId: "actor",
      transactionType: InventoryTransactionTypeEnum.PURCHASE_IN,
      quantityBefore: "0.00",
      quantityDelta: "1.00",
      quantityAfter: "1.00",
      unitCost: "12.345678",
      valueDelta: "12.35",
      createdAt: new Date("2026-01-01"),
    };
    await source.manager.insert(InventoryTransaction, [
      { ...common, id: firstId, householdId: "household-a" },
      { ...common, id: secondId, householdId: "household-a" },
      { ...common, id: otherId, householdId: "household-b" },
    ]);

    jest.mocked(getShoppingHouseholdId).mockImplementation(async (_manager, userId) => {
      if (userId === "no-household") throw new ForbiddenError("Bạn không thuộc hộ gia đình nào");
      return userId === "user-b" ? "household-b" : "household-a";
    });
    repository = new InventoryTransactionRepository();
    jest.spyOn(repository, "getRepository").mockReturnValue(source.getRepository(InventoryTransaction));
    const router = new InventoryTransactionRouter(
      new InventoryTransactionController(new InventoryTransactionService(repository)),
    );
    const app = express();
    app.use(express.json(), router.getRouter());
    const handleError: ErrorRequestHandler = (error, _req, res, _next) => {
      res.status(error.statusCode || 500).json({ message: error.message });
    };
    app.use(handleError);
    server = app.listen(0, "127.0.0.1");
    await new Promise<void>((resolve) => server.once("listening", resolve));
    url = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
  });

  afterAll(async () => {
    if (server) await new Promise<void>((resolve, reject) => server.close((error) => error ? reject(error) : resolve()));
    if (source?.isInitialized) await source.destroy();
  });

  it("scopes list and count before paging and ignores a client household ID", async () => {
    const first = await fetch(`${url}/?page=1&size=1&householdId=household-b`);
    const second = await fetch(`${url}/?page=2&size=1`);
    const body = await first.json() as { data: Array<Record<string, unknown>>; pagination: { totalRecords: number; totalPages: number } };
    const next = await second.json() as { data: Array<{ id: string }> };
    expect(first.status).toBe(200);
    expect(body.pagination).toMatchObject({ totalRecords: 2, totalPages: 2 });
    expect(body.data[0]).toMatchObject({
      id: secondId,
      householdId: "household-a",
      ingredient: { id: "ingredient", name: "Cà rốt" },
      unit: { id: "unit", name: "kg" },
      actor: { id: "actor", name: "Thành viên" },
    });
    expect(body.data[0].actor).not.toHaveProperty("email");
    expect(next.data.map(({ id }) => id)).toEqual([firstId]);
  });

  it("allows detail only within the authenticated household", async () => {
    const own = await fetch(`${url}/${firstId}`);
    const other = await fetch(`${url}/${otherId}`);
    const otherOwner = await fetch(`${url}/${otherId}`, { headers: { "x-test-user": "user-b" } });
    expect(own.status).toBe(200);
    expect(other.status).toBe(404);
    expect(otherOwner.status).toBe(200);
  });

  it("fails closed when the base detail query has no household scope", async () => {
    await expect(repository.findById(firstId)).rejects.toThrow("Thiếu phạm vi gia đình");
  });

  it("rejects users without membership and direct mutations", async () => {
    expect((await fetch(url, { headers: { "x-test-user": "no-household" } })).status).toBe(403);
    expect((await fetch(`${url}/${firstId}`, { headers: { "x-test-user": "no-household" } })).status).toBe(403);
    expect((await fetch(url, { method: "POST" })).status).toBe(503);
    expect((await fetch(`${url}/${firstId}`, { method: "PUT" })).status).toBe(503);
    expect((await fetch(`${url}/${firstId}`, { method: "DELETE" })).status).toBe(503);
    expect(await source.manager.count(InventoryTransaction)).toBe(3);
  });

  it("rejects invalid pagination", async () => {
    expect((await fetch(`${url}/?page=0`)).status).toBe(400);
    expect((await fetch(`${url}/?size=101`)).status).toBe(400);
  });

  it("filters Vietnam calendar dates before paging and serializes local timestamps", async () => {
    const nextDayId = "00000000-0000-4000-8000-000000000004";
    const first = await source.manager.findOneByOrFail(InventoryTransaction, { id: firstId });
    await source.manager.insert(InventoryTransaction, { ...first, id: nextDayId });
    const table = source.getRepository(InventoryTransaction).metadata.tableName;
    await source.manager.query(`UPDATE "${table}" SET "createdAt" = ? WHERE "id" = ?`,
      ["2026-01-01 23:59:59.999", secondId]);
    await source.manager.query(`UPDATE "${table}" SET "createdAt" = ? WHERE "id" = ?`,
      ["2026-01-02 00:00:00.000", nextDayId]);

    const response = await fetch(`${url}/?fromDate=2026-01-01&toDate=2026-01-02&page=1&size=1`);
    const body = await response.json() as {
      data: Array<{ id: string; createdAt: string }>;
      pagination: { totalRecords: number; totalPages: number };
    };
    const secondPage = await fetch(`${url}/?fromDate=2026-01-01&toDate=2026-01-02&page=2&size=1`);
    const secondBody = await secondPage.json() as { data: Array<{ id: string; createdAt: string }> };
    const fromOnly = await fetch(`${url}/?fromDate=2026-01-02`);
    const fromBody = await fromOnly.json() as { data: Array<{ id: string }> };
    const toOnly = await fetch(`${url}/?toDate=2026-01-01`);
    const toBody = await toOnly.json() as { data: Array<{ id: string }> };
    const otherHousehold = await fetch(`${url}/?fromDate=2026-01-01&toDate=2026-01-02`, {
      headers: { "x-test-user": "user-b" },
    });
    const otherBody = await otherHousehold.json() as { data: Array<{ id: string }> };
    const detail = await fetch(`${url}/${firstId}`);
    const detailBody = await detail.json() as { data: { createdAt: string } };

    expect(response.status).toBe(200);
    expect(body.pagination).toMatchObject({ totalRecords: 2, totalPages: 2 });
    expect(body.data).toMatchObject([{ id: secondId, createdAt: "2026-01-01T16:59:59.999Z" }]);
    expect(secondBody.data).toMatchObject([{ id: firstId, createdAt: "2025-12-31T17:00:00.000Z" }]);
    expect(fromBody.data.map(({ id }) => id)).toEqual([nextDayId]);
    expect(toBody.data).toEqual([]);
    expect(otherBody.data.map(({ id }) => id)).toEqual([otherId]);
    expect(detailBody.data.createdAt).toBe("2025-12-31T17:00:00.000Z");
  });

  it("rejects invalid or reversed calendar dates", async () => {
    for (const query of [
      "fromDate=2026-02-30",
      "toDate=2026-01-01T00:00:00Z",
      "fromDate=2026-01-02&toDate=2026-01-02",
      "fromDate=2026-01-03&toDate=2026-01-02",
    ]) {
      expect((await fetch(`${url}/?${query}`)).status).toBe(400);
    }
  });
});
