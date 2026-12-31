import "reflect-metadata";
import { afterAll, beforeAll, describe, expect, it, jest } from "@jest/globals";
import express from "express";
import { Server } from "http";
import { AddressInfo } from "net";
import { DataSource, EntitySchema } from "typeorm";
import DatabaseConfig from "@/config/database";
import { FridgeItem } from "@/database/models/FridgeItem";
import type { ShoppingListItem } from "@/database/models/ShoppingListItem";
import { getShoppingHouseholdId } from "@/module/shoppingList/shoppingList.access";
import { FridgeItemStatusEnum, StorageLocationEnum } from "@/shared/constants/enum";
import { FridgeItemController } from "./fridgeItem.controller";
import { FridgeItemService } from "./fridgeItem.service";

jest.mock("@/config/database", () => ({
  __esModule: true,
  default: { manager: { createQueryBuilder: jest.fn() } },
}));
jest.mock("@/module/shoppingList/shoppingList.access", () => ({
  getShoppingHouseholdId: jest.fn(),
  getShoppingUserId: jest.fn(() => "authenticated-user"),
}));
jest.mock("./fridgeItem.service", () => ({ FridgeItemService: class {} }));

describe("fridge available stock", () => {
  let source: DataSource;
  let server: Server;
  let url: string;

  beforeAll(async () => {
    const list = new EntitySchema({
      name: "TestShoppingList",
      columns: {
        id: { type: "varchar", primary: true },
        householdId: { type: "varchar" },
      },
    });
    const item = new EntitySchema<ShoppingListItem>({
      name: "TestShoppingListItem",
      columns: {
        id: { type: "varchar", primary: true },
        shoppingListId: { type: "varchar" },
      },
      relations: {
        shoppingList: {
          type: "many-to-one", target: "TestShoppingList", joinColumn: { name: "shoppingListId" },
        },
      },
    });
    const ingredient = new EntitySchema({
      name: "TestIngredient",
      columns: { id: { type: "varchar", primary: true } },
    });
    const unit = new EntitySchema({
      name: "TestUnit",
      columns: { id: { type: "varchar", primary: true } },
    });
    const fridge = new EntitySchema<FridgeItem>({
      name: "TestFridgeItem",
      target: FridgeItem,
      columns: {
        id: { type: "varchar", primary: true },
        householdId: { type: "varchar" },
        shoppingListItemId: { type: "varchar" },
        ingredientId: { type: "varchar", nullable: true },
        unitId: { type: "varchar", nullable: true },
        quantity: { type: "numeric" },
        status: { type: "varchar" },
        location: { type: "varchar" },
        expiryDate: { type: "datetime", nullable: true },
        createdAt: { type: "datetime" },
      },
      relations: {
        shoppingListItem: {
          type: "many-to-one", target: "TestShoppingListItem", joinColumn: { name: "shoppingListItemId" },
        },
        ingredient: { type: "many-to-one", target: "TestIngredient", joinColumn: { name: "ingredientId" } },
        unit: { type: "many-to-one", target: "TestUnit", joinColumn: { name: "unitId" } },
      },
    });
    source = new DataSource({
      type: "sqlite", database: ":memory:", entities: [list, item, ingredient, unit, fridge], synchronize: true,
    });
    await source.initialize();
    await source.manager.insert("TestShoppingList", [
      { id: "list", householdId: "authorized-household" },
      { id: "other-list", householdId: "other-household" },
    ]);
    await source.manager.insert("TestShoppingListItem", [
      { id: "item", shoppingListId: "list" },
      { id: "other-item", shoppingListId: "other-list" },
    ]);
    const common = {
      householdId: "authorized-household",
      shoppingListItemId: "item",
      location: StorageLocationEnum.FRIDGE,
      expiryDate: null,
    };
    await source.manager.insert(FridgeItem, [
      { ...common, id: "consumed", quantity: 0, status: FridgeItemStatusEnum.CONSUMED, createdAt: new Date("2026-01-05") },
      { ...common, id: "discarded", quantity: 0, status: FridgeItemStatusEnum.DISCARDED, createdAt: new Date("2026-01-04") },
      { ...common, id: "expired", quantity: 0.5, status: FridgeItemStatusEnum.EXPIRED, expiryDate: new Date("2020-01-01"), createdAt: new Date("2026-01-03") },
      { ...common, id: "available", quantity: 1, status: FridgeItemStatusEnum.AVAILABLE, createdAt: new Date("2026-01-02") },
      { ...common, id: "other", householdId: "other-household", shoppingListItemId: "other-item", quantity: 9, status: FridgeItemStatusEnum.AVAILABLE, createdAt: new Date("2026-01-01") },
    ]);

    jest.mocked(getShoppingHouseholdId).mockResolvedValue("authorized-household");
    jest.mocked(DatabaseConfig.manager.createQueryBuilder).mockImplementation(
      () => source.getRepository(FridgeItem).createQueryBuilder("fridge"),
    );
    const controller = new FridgeItemController({} as FridgeItemService);
    const app = express();
    app.get("/fridge-item", controller.listForHousehold);
    app.get("/fridge-item/:id", controller.getForHousehold);
    server = app.listen(0, "127.0.0.1");
    await new Promise<void>((resolve) => server.once("listening", resolve));
    url = `http://127.0.0.1:${(server.address() as AddressInfo).port}/fridge-item`;
  });

  afterAll(async () => {
    if (server) {
      await new Promise<void>((resolve, reject) => server.close((error) => error ? reject(error) : resolve()));
    }
    if (source?.isInitialized) await source.destroy();
  });

  it("filters before counting and paging while retaining expired and zero-stock batches", async () => {
    const first = await fetch(`${url}?page=1&size=1&location=FRIDGE`);
    const second = await fetch(`${url}?page=2&size=1&location=FRIDGE`);
    const firstBody = await first.json() as { data: { id: string }[]; pagination: { totalRecords: number; totalPages: number } };
    const secondBody = await second.json() as { data: { id: string }[] };
    expect(first.status).toBe(200);
    expect(firstBody.data.map(({ id }) => id)).toEqual(["expired"]);
    expect(firstBody.pagination).toMatchObject({ totalRecords: 2, totalPages: 2 });
    expect(secondBody.data.map(({ id }) => id)).toEqual(["available"]);

    const detail = await fetch(`${url}/consumed`);
    expect(detail.status).toBe(200);
    expect((await detail.json() as { data: { id: string } }).data.id).toBe("consumed");
    expect(await source.manager.count(FridgeItem)).toBe(5);
  });
});
