import "reflect-metadata";
import { afterAll, beforeAll, describe, expect, it, jest } from "@jest/globals";
import express, { ErrorRequestHandler } from "express";
import { Server } from "http";
import { AddressInfo } from "net";
import { MealPlanAiController } from "./mealPlanAi.controller";
import { MealPlanAiRouter } from "./mealPlanAi.route";
import { MealPlanAiService } from "./mealPlanAi.service";

jest.mock("@/config/database", () => ({ __esModule: true, default: {} }));
jest.mock("@/shared/utils/repositoryFactory", () => ({ RepositoryFactory: {} }));

describe("meal plan AI routes", () => {
  const service = {
    suggest: jest.fn<() => Promise<object>>().mockResolvedValue({ suggestions: [] }),
    confirm: jest.fn<() => Promise<object>>().mockResolvedValue({ id: "plan" }),
  };
  const id = "00000000-0000-4000-8000-000000000001";
  let server: Server;
  let url: string;

  beforeAll(async () => {
    const app = express();
    app.use(express.json(), (req, _res, next) => {
      req.user = { userId: id } as typeof req.user;
      const permissions = (req.header("x-permissions") ?? "").split(",");
      req.permissions = {
        ai: permissions.includes("ai") ? ["read"] : [],
        mealPlan: permissions.includes("meal") ? ["read", "create"] : [],
        fridgeItem: permissions.includes("fridge") ? ["read"] : [],
      } as typeof req.permissions;
      next();
    }, new MealPlanAiRouter(new MealPlanAiController(service as unknown as MealPlanAiService)).getRouter());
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

  it("requires AI and meal plan permissions, plus fridge permission when requested", async () => {
    const body = {
      weekStart: "2026-12-28", slots: [{ date: "2026-12-28", mealType: "lunch", servings: 1 }],
      includeOwnDietaryProfile: false, consentedMemberIds: [], includeFridgeContext: true, geminiConsent: true,
    };
    const request = (permissions: string) => fetch(`${url}/ai-suggest`, {
      method: "POST", headers: { "content-type": "application/json", "x-permissions": permissions },
      body: JSON.stringify(body),
    });
    expect((await request("meal,fridge")).status).toBe(401);
    expect((await request("ai,meal")).status).toBe(401);
    const response = await request("ai,meal,fridge");
    expect(response.status).toBe(200);
    expect(response.headers.get("cache-control")).toBe("no-store");
    expect(service.suggest).toHaveBeenCalledTimes(1);
  });

  it("requires acknowledgement and create permission for confirmation", async () => {
    const body = {
      weekStart: "2026-12-28", includeOwnDietaryProfile: false, consentedMemberIds: [],
      items: [{ date: "2026-12-28", mealType: "lunch", servings: 1, recipeId: id }],
    };
    const request = (permissions: string, value: object) => fetch(`${url}/ai-confirm`, {
      method: "POST", headers: { "content-type": "application/json", "x-permissions": permissions },
      body: JSON.stringify(value),
    });
    expect((await request("ai", body)).status).toBe(401);
    expect((await request("meal", body)).status).toBe(400);
    expect((await request("meal", { ...body, items: [{ ...body.items[0], allergyAcknowledged: true }] })).status).toBe(201);
    expect(service.confirm).toHaveBeenCalledTimes(1);
  });
});
