import "reflect-metadata";
import { afterAll, beforeAll, describe, expect, it, jest } from "@jest/globals";
import express, { ErrorRequestHandler } from "express";
import { Server } from "http";
import { AddressInfo } from "net";
import DatabaseConfig from "@/config/database";
import { DietTypeEnum } from "@/shared/constants/enum";
import { DietaryProfileController } from "./dietaryProfile.controller";
import { DietaryProfileRepository } from "./dietaryProfile.repository";
import { DietaryProfileRouter } from "./dietaryProfile.route";
import { DietaryProfileService } from "./dietaryProfile.service";

jest.mock("@/config/database", () => ({
  __esModule: true,
  DatabaseConfig: {},
  default: {},
}));
jest.mock("@/shared/utils/repositoryFactory", () => ({ RepositoryFactory: {} }));

describe("personal dietary profile routes", () => {
  const service = new DietaryProfileService(new DietaryProfileRepository());
  const findMine = jest.spyOn(service, "findMine");
  const saveMine = jest.spyOn(service, "saveMine");
  const setAiConsent = jest.spyOn(service, "setAiConsent");
  const setGeminiConsent = jest.spyOn(service, "setGeminiConsent");
  let server: Server;
  let url: string;

  beforeAll(async () => {
    const controller = new DietaryProfileController(service);
    controller.getAllWithPagination = async (_req, res) => res.status(204).end();
    const app = express();
    app.use(express.json(), (req, _res, next) => {
      const user = req.header("x-test-user");
      if (user) req.user = { userId: user, username: user };
      next();
    }, new DietaryProfileRouter(controller).getRouter());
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

  it("uses the authenticated user and disables caching", async () => {
    findMine.mockResolvedValueOnce(null);
    const response = await fetch(`${url}/me`, { headers: { "x-test-user": "user-a" } });
    expect(response.status).toBe(200);
    expect(response.headers.get("cache-control")).toBe("no-store");
    expect(findMine.mock.calls[0][0].user?.userId).toBe("user-a");
    expect(await response.json()).toMatchObject({ data: null });
  });

  it("strips client ownership fields and validates personal input", async () => {
    const payload = {
      dietType: DietTypeEnum.VEGAN,
      allergies: ["lạc"],
      allergiesConfirmed: true,
      dislikedIngredients: [],
      calorieTarget: 1800,
      heightCm: 165.5,
      weightKg: 55.3,
      activityLevel: null,
    };
    saveMine.mockResolvedValueOnce({ id: "profile", ...payload });
    const response = await fetch(`${url}/me`, {
      method: "PUT",
      headers: { "content-type": "application/json", "x-test-user": "user-a" },
      body: JSON.stringify({ ...payload, userId: "user-b", householdId: "household-b" }),
    });
    expect(response.status).toBe(200);
    expect(saveMine.mock.calls[0][0].user?.userId).toBe("user-a");
    expect(saveMine.mock.calls[0][1]).toEqual(payload);
    const invalid = await fetch(`${url}/me`, {
      method: "PUT",
      headers: { "content-type": "application/json", "x-test-user": "user-a" },
      body: JSON.stringify({ ...payload, calorieTarget: -1 }),
    });
    expect(invalid.status).toBe(400);
    for (const metrics of [{ heightCm: 0 }, { weightKg: -1 }, { weightKg: 55.55 }, { heightCm: "165" }]) {
      const rejected = await fetch(`${url}/me`, {
        method: "PUT",
        headers: { "content-type": "application/json", "x-test-user": "user-a" },
        body: JSON.stringify({ ...payload, ...metrics }),
      });
      expect(rejected.status).toBe(400);
    }
    expect(saveMine).toHaveBeenCalledTimes(1);
  });

  it("returns a member profile only within the viewer's active household", async () => {
    const memberId = "5c28a315-4739-4c7d-b879-1978989e1d3d";
    const findOne = jest.fn<(entity: unknown, options: { where: Record<string, unknown> }) => Promise<object | null>>();
    const find = jest.fn<(options: object) => Promise<object[]>>().mockResolvedValue([]);
    Object.assign(DatabaseConfig, { manager: { findOne } });
    jest.spyOn(service["repository"], "getRepository").mockReturnValue({ find } as never);
    const request = () => fetch(`${url}/members/${memberId}`, { headers: { "x-test-user": "user-a" } });
    const viewer = () => findOne
      .mockResolvedValueOnce({ id: "viewer", householdId: "household-a" })
      .mockResolvedValueOnce({ id: "household-a" });

    viewer().mockResolvedValueOnce(null);
    expect((await request()).status).toBe(404);
    expect(findOne.mock.calls[2][1].where).toMatchObject({ id: memberId, householdId: "household-a" });
    expect(find).not.toHaveBeenCalled();

    viewer().mockResolvedValueOnce({ id: memberId, userId: "user-b" });
    const response = await request();
    expect(response.status).toBe(200);
    expect(response.headers.get("cache-control")).toBe("no-store");
    expect(find).toHaveBeenCalledWith(expect.objectContaining({ where: expect.objectContaining({ userId: "user-b" }) }));

    findOne.mockResolvedValueOnce(null);
    expect((await request()).status).toBe(403);
    expect(find).toHaveBeenCalledTimes(1);
  });

  it("limits generic routes to system administrators", async () => {
    const anonymous = await fetch(url);
    const member = await fetch(url, { headers: { "x-test-user": "member" } });
    const admin = await fetch(url, { headers: { "x-test-user": "admin" } });
    expect(anonymous.status).toBe(401);
    expect(member.status).toBe(403);
    expect(admin.status).toBe(204);
  });

  it("allows only the authenticated user to set their own AI consent", async () => {
    setAiConsent.mockResolvedValueOnce({ consent: true });
    const response = await fetch(`${url}/me/ai-consent`, {
      method: "PUT",
      headers: { "content-type": "application/json", "x-test-user": "user-a" },
      body: JSON.stringify({ consent: true, userId: "user-b", householdId: "other" }),
    });
    expect(response.status).toBe(200);
    expect(response.headers.get("cache-control")).toBe("no-store");
    expect(setAiConsent.mock.calls[0][0].user?.userId).toBe("user-a");
    expect(setAiConsent.mock.calls[0][1]).toBe(true);
    expect((await fetch(`${url}/me/ai-consent`, {
      method: "PUT", headers: { "content-type": "application/json", "x-test-user": "user-a" },
      body: JSON.stringify({ consent: "true" }),
    })).status).toBe(400);
    expect(setAiConsent).toHaveBeenCalledTimes(1);
  });

  it("validates Gemini consent and uses the authenticated account", async () => {
    setGeminiConsent.mockResolvedValueOnce({ consent: true });
    const response = await fetch(`${url}/me/gemini-consent`, {
      method: "PUT",
      headers: { "content-type": "application/json", "x-test-user": "user-a" },
      body: JSON.stringify({ consent: true, userId: "user-b", householdId: "other" }),
    });
    expect(response.status).toBe(200);
    expect(response.headers.get("cache-control")).toBe("no-store");
    expect(setGeminiConsent.mock.calls[0][0].user?.userId).toBe("user-a");
    expect(setGeminiConsent.mock.calls[0][1]).toBe(true);
    expect((await fetch(`${url}/me/gemini-consent`, {
      method: "PUT", headers: { "content-type": "application/json", "x-test-user": "user-a" },
      body: JSON.stringify({ consent: "true" }),
    })).status).toBe(400);
    expect(setGeminiConsent).toHaveBeenCalledTimes(1);
  });
});
