import "reflect-metadata";
import { afterAll, beforeAll, beforeEach, describe, expect, it, jest } from "@jest/globals";
import express, { ErrorRequestHandler } from "express";
import { Server } from "http";
import { AddressInfo } from "net";
import { SelectQueryBuilder } from "typeorm";
import DatabaseConfig from "@/config/database";
import { FridgeItem } from "@/database/models/FridgeItem";
import { getShoppingHouseholdId } from "@/module/shoppingList/shoppingList.access";
import { zodValidate } from "@/shared/middleware/validation.middleware";
import { FridgeItemController } from "./fridgeItem.controller";
import { FridgeItemService } from "./fridgeItem.service";
import { FridgeItemQuerySchema } from "./fridgeItem.validator";

jest.mock("@/config/database", () => ({
  __esModule: true,
  default: { manager: { createQueryBuilder: jest.fn() } },
}));
jest.mock("@/module/shoppingList/shoppingList.access", () => ({
  getShoppingHouseholdId: jest.fn(),
  getShoppingUserId: jest.fn(() => "authenticated-user"),
}));
jest.mock("./fridgeItem.service", () => ({ FridgeItemService: class {} }));

describe("fridge location filter", () => {
  const query = {
    innerJoin: jest.fn<(...args: unknown[]) => unknown>(),
    leftJoinAndSelect: jest.fn<(...args: unknown[]) => unknown>(),
    andWhere: jest.fn<(...args: unknown[]) => unknown>(),
    orderBy: jest.fn<(...args: unknown[]) => unknown>(),
    addOrderBy: jest.fn<(...args: unknown[]) => unknown>(),
    skip: jest.fn<(...args: unknown[]) => unknown>(),
    take: jest.fn<(...args: unknown[]) => unknown>(),
    getManyAndCount: jest.fn<() => Promise<[object[], number]>>(),
  };
  let server: Server;
  let url: string;

  beforeAll(async () => {
    const controller = new FridgeItemController({} as FridgeItemService);
    const app = express();
    app.get("/fridge-item", zodValidate(FridgeItemQuerySchema, "query"), controller.listForHousehold);
    const handleError: ErrorRequestHandler = (err, _req, res, _next) => {
      res.status(err.statusCode || 500).json({ message: err.message });
    };
    app.use(handleError);
    server = app.listen(0, "127.0.0.1");
    await new Promise<void>((resolve) => server.once("listening", resolve));
    url = `http://127.0.0.1:${(server.address() as AddressInfo).port}/fridge-item`;
  });

  beforeEach(() => {
    jest.clearAllMocks();
    for (const method of [
      query.innerJoin, query.leftJoinAndSelect, query.andWhere, query.orderBy,
      query.addOrderBy, query.skip, query.take,
    ]) method.mockReturnValue(query);
    query.getManyAndCount.mockResolvedValue([[{ id: "batch" }], 3]);
    jest.mocked(DatabaseConfig.manager.createQueryBuilder)
      .mockReturnValue(query as unknown as SelectQueryBuilder<FridgeItem>);
    jest.mocked(getShoppingHouseholdId).mockResolvedValue("authorized-household");
  });

  afterAll(async () => {
    await new Promise<void>((resolve, reject) =>
      server.close((error) => error ? reject(error) : resolve()),
    );
  });

  it("filters the authenticated household before pagination and reports the filtered count", async () => {
    const response = await fetch(`${url}?location=FREEZER&page=2&size=2&householdId=other`);
    const body = await response.json() as { data: object[]; pagination: { totalRecords: number; totalPages: number } };
    expect(response.status).toBe(200);
    expect(query.innerJoin).toHaveBeenCalledWith(
      "item.shoppingList", "list", "list.householdId = :householdId", { householdId: "authorized-household" },
    );
    expect(query.andWhere).toHaveBeenCalledWith("fridge.quantity > :minQuantity", { minQuantity: 0 });
    expect(query.andWhere).toHaveBeenCalledWith("fridge.location = :location", { location: "FREEZER" });
    expect(query.andWhere.mock.invocationCallOrder[0]).toBeLessThan(query.skip.mock.invocationCallOrder[0]);
    expect(query.skip).toHaveBeenCalledWith(2);
    expect(query.take).toHaveBeenCalledWith(2);
    expect(body.data).toEqual([{ id: "batch" }]);
    expect(body.pagination).toMatchObject({ totalRecords: 3, totalPages: 2 });
  });

  it("returns all locations when the filter is omitted", async () => {
    const response = await fetch(url);
    expect(response.status).toBe(200);
    expect(query.andWhere).toHaveBeenCalledTimes(1);
    expect(query.andWhere).toHaveBeenCalledWith("fridge.quantity > :minQuantity", { minQuantity: 0 });
  });

  it("searches by ingredient name before pagination and escapes wildcards", async () => {
    const response = await fetch(`${url}?keyword=${encodeURIComponent(" 50%_sữa ")}`);
    expect(response.status).toBe(200);
    expect(query.andWhere).toHaveBeenCalledWith(
      "ingredient.name ILIKE :keyword", { keyword: "%50\\%\\_sữa%" },
    );
    expect(query.andWhere.mock.invocationCallOrder[1]).toBeLessThan(query.skip.mock.invocationCallOrder[0]);
  });

  it("rejects an invalid location before querying", async () => {
    const response = await fetch(`${url}?location=INVALID`);
    expect(response.status).toBe(400);
    expect(DatabaseConfig.manager.createQueryBuilder).not.toHaveBeenCalled();
  });
});
