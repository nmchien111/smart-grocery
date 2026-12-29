import "reflect-metadata";
import { afterAll, beforeAll, describe, expect, it, jest } from "@jest/globals";
import express, { ErrorRequestHandler } from "express";
import { Server } from "http";
import { AddressInfo } from "net";
import { MealPlanController } from "./mealPlan.controller";
import { MealPlanRouter } from "./mealPlan.route";
import { MealPlanService } from "./mealPlan.service";
import { AddWeeklyMealItemDto, EditWeeklyMealItemDto } from "./mealPlan.validator";
import { createMealPlanShoppingList, previewMealPlanRequirements } from "./mealPlan.requirements";
import DatabaseConfig from "@/config/database";
import { authorization } from "@/shared/middleware/auth.middleware";

jest.mock("@/shared/utils/repositoryFactory", () => ({ RepositoryFactory: {} }));
jest.mock("./mealPlan.requirements", () => ({
  previewMealPlanRequirements: jest.fn(),
  createMealPlanShoppingList: jest.fn(),
}));

describe("weekly meal plan routes", () => {
  const service = {
    listWeekForUser: jest.fn<(userId: string, weekStart: string) => Promise<unknown[]>>().mockResolvedValue([]),
    addItemForUser: jest.fn<(userId: string, input: AddWeeklyMealItemDto) => Promise<object>>().mockResolvedValue({ id: "item" }),
    updateItemForUser: jest.fn<(userId: string, itemId: string, input: EditWeeklyMealItemDto) => Promise<object>>().mockResolvedValue({ id: "item" }),
    deleteItemForUser: jest.fn<(userId: string, itemId: string) => Promise<void>>().mockResolvedValue(),
  };
  let server: Server;
  let url: string;
  const id = "00000000-0000-4000-8000-000000000001";

  beforeAll(async () => {
    const app = express();
    app.use(express.json(), (req, _res, next) => {
      req.user = { userId: id } as typeof req.user;
      req.permissions = {
        mealPlan: (req.header("x-permissions") ?? "").split(",").filter(Boolean),
        recipe: (req.header("x-recipe") ?? "").split(",").filter(Boolean),
        fridgeItem: (req.header("x-fridge") ?? "").split(",").filter(Boolean),
        shoppingList: (req.header("x-shopping") ?? "").split(",").filter(Boolean),
      } as typeof req.permissions;
      next();
    });
    app.use(new MealPlanRouter(new MealPlanController(service as unknown as MealPlanService)).getRouter());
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
  });

  it("requires read permission and a valid week", async () => {
    expect((await fetch(`${url}/?weekStart=2026-12-28`)).status).toBe(401);
    expect((await fetch(`${url}/?weekStart=2026-12-29`, { headers: { "x-permissions": "read" } })).status).toBe(400);
    const response = await fetch(`${url}/?weekStart=2026-12-28&householdId=forged`, {
      headers: { "x-permissions": "read" },
    });
    expect(response.status).toBe(200);
    expect(await response.json()).toMatchObject({ data: [] });
    expect(service.listWeekForUser).toHaveBeenCalledWith(id, "2026-12-28");
  });

  it("validates and authorizes item actions without trusting a client household", async () => {
    const body = JSON.stringify({
      weekStart: "2026-12-28", date: "2026-12-28", mealType: "lunch",
      recipeId: id, householdId: "forged",
    });
    const request = (permissions: string) => ({
      method: "POST",
      headers: { "content-type": "application/json", "x-permissions": permissions },
      body,
    });
    expect((await fetch(`${url}/items`, request("read"))).status).toBe(401);
    expect((await fetch(`${url}/items`, request("create"))).status).toBe(201);
    expect(service.addItemForUser).toHaveBeenCalledWith(id, expect.objectContaining({
      weekStart: "2026-12-28", date: "2026-12-28", recipeId: id, servings: 1,
    }));
    expect(service.addItemForUser.mock.calls[0][1]).not.toHaveProperty("householdId");
    expect((await fetch(`${url}/items/${id}`, { method: "DELETE", headers: { "x-permissions": "read" } })).status).toBe(401);
    expect((await fetch(`${url}/items/${id}`, { method: "DELETE", headers: { "x-permissions": "delete" } })).status).toBe(200);
    expect((await fetch(url, { method: "POST", headers: { "x-permissions": "create" } })).status).toBe(404);
  });

  it("requires all read permissions for preview and create/update permissions for shopping", async () => {
    jest.mocked(previewMealPlanRequirements).mockResolvedValue({
      lines: [], optional: [], warnings: [], incomplete: false, revision: "a".repeat(64),
    });
    jest.mocked(createMealPlanShoppingList).mockResolvedValue({ id });
    const body = { weekStart: "2026-12-28", itemIds: [id], optionalIngredientIds: [] };
    const headers = {
      "content-type": "application/json", "x-permissions": "read",
      "x-recipe": "read", "x-fridge": "read", "x-shopping": "read",
    };
    const preview = (custom: Record<string, string>) => fetch(`${url}/requirements`, {
      method: "POST", headers: { ...headers, ...custom }, body: JSON.stringify(body),
    });
    expect((await preview({ "x-fridge": "" })).status).toBe(401);
    expect((await preview({})).status).toBe(200);
    expect(previewMealPlanRequirements).toHaveBeenCalledWith(id, body);
    const createBody = {
      ...body, requestId: id, revision: "a".repeat(64), name: "Đi chợ",
      shoppingDate: "2026-12-29", items: [{ ingredientId: id, quantity: 1 }],
    };
    const create = (shopping: string) => fetch(`${url}/requirements/shopping-list`, {
      method: "POST", headers: { ...headers, "x-shopping": shopping }, body: JSON.stringify(createBody),
    });
    expect((await create("read,create")).status).toBe(401);
    expect((await create("read,create,update")).status).toBe(201);
    expect(createMealPlanShoppingList).toHaveBeenCalledWith(id, createBody);
  });

  it("accepts authenticated requirements requests without trusting the injected creator ID", async () => {
    const findOne = jest.fn<() => Promise<object>>().mockResolvedValue({
      id, username: "test", isActive: true, canLogin: true, roleId: id,
      role: { id, permissions: {
        mealPlan: ["read"], recipe: ["read"], fridgeItem: ["read"],
        shoppingList: ["read", "create", "update"],
      } },
    });
    const repository = jest.spyOn(DatabaseConfig, "getRepository").mockReturnValue(
      { findOne } as unknown as ReturnType<typeof DatabaseConfig.getRepository>,
    );
    const app = express();
    app.use(express.json(), (req, _res, next) => {
      req.user = { userId: id } as typeof req.user;
      next();
    }, authorization);
    app.use(new MealPlanRouter(new MealPlanController(service as unknown as MealPlanService)).getRouter());
    const handleError: ErrorRequestHandler = (error, _req, res, _next) => {
      res.status(error.statusCode || 500).json({ message: error.message });
    };
    app.use(handleError);
    const authServer = app.listen(0, "127.0.0.1");
    try {
      await new Promise<void>((resolve) => authServer.once("listening", resolve));
      const base = `http://127.0.0.1:${(authServer.address() as AddressInfo).port}`;
      const body = { weekStart: "2026-12-28", itemIds: [id], optionalIngredientIds: [] };
      const post = (path: string, value: object) => fetch(`${base}${path}`, {
        method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(value),
      });
      jest.mocked(previewMealPlanRequirements).mockResolvedValue({
        lines: [], optional: [], warnings: [], incomplete: false, revision: "a".repeat(64),
      });
      jest.mocked(createMealPlanShoppingList).mockResolvedValue({ id });
      expect((await post("/requirements", { ...body, creatorId: "forged" })).status).toBe(200);
      expect(previewMealPlanRequirements).toHaveBeenLastCalledWith(id, body);
      const shopping = {
        ...body, requestId: id, revision: "a".repeat(64), name: "Đi chợ",
        shoppingDate: "2026-12-29", items: [{ ingredientId: id, quantity: 1 }],
      };
      expect((await post("/requirements/shopping-list", shopping)).status).toBe(201);
      expect(createMealPlanShoppingList).toHaveBeenLastCalledWith(id, shopping);
      expect((await post("/requirements", { ...body, extra: true })).status).toBe(400);
    } finally {
      repository.mockRestore();
      await new Promise<void>((resolve, reject) => authServer.close((error) => error ? reject(error) : resolve()));
    }
  });
});
