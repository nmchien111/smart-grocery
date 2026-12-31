import "reflect-metadata";
import { afterAll, beforeAll, beforeEach, describe, expect, it, jest } from "@jest/globals";
import express, { ErrorRequestHandler } from "express";
import { Server } from "http";
import { AddressInfo } from "net";
import DatabaseConfig from "@/config/database";
import { requestGeminiJson } from "@/module/ai/gemini.client";
import { AttributeTypeEnum } from "@/shared/constants/enum";
import { RecipeAiClient } from "./recipeAi.client";
import { RecipeAiService } from "./recipeAi.service";
import { GenerateRecipeDraftDto, GenerateRecipeDraftSchema } from "./recipeAi.validator";
import { RecipeAiController } from "./recipeAi.controller";
import { RecipeController } from "./recipe.controller";
import { RecipeRouter } from "./recipe.route";
import { RecipeService } from "./recipe.service";

jest.mock("@/config/database", () => ({ __esModule: true, default: { manager: {} } }));
jest.mock("@/shared/utils/repositoryFactory", () => ({ RepositoryFactory: {} }));
jest.mock("@/module/ai/gemini.client", () => ({ requestGeminiJson: jest.fn() }));

const request = { count: 1, request: "món gia đình", geminiConsent: true as const };
const generated = {
  name: "Canh", description: "Món canh", instructions: "Nấu chín",
  prepTimeMinutes: 10, cookTimeMinutes: 20, servings: 2,
  ingredients: [{ name: "Trứng", unit: "quả", quantity: 2, note: "" }],
};
const { instructions: _instructions, ...base } = generated;
const geminiRecipe = { ...base, steps: ["Sơ chế", "Nấu\nchín"] };

describe("Gemini recipe drafts", () => {
  beforeEach(() => { jest.clearAllMocks(); });

  it("requires explicit consent and bounds the request", () => {
    expect(GenerateRecipeDraftSchema.safeParse(request).success).toBe(true);
    expect(GenerateRecipeDraftSchema.safeParse({ ...request, geminiConsent: false }).success).toBe(false);
    expect(GenerateRecipeDraftSchema.safeParse({ ...request, count: 11 }).success).toBe(false);
    expect(GenerateRecipeDraftSchema.safeParse({ ...request, request: "a".repeat(301) }).success).toBe(false);
  });

  it("sends the request with the ingredient catalog, and rejects malformed or incomplete output", async () => {
    const client = new RecipeAiClient();
    const catalog = { availableIngredients: [{ name: "Trứng", units: ["quả"] }], requiredIngredients: ["Trứng"] };
    jest.mocked(requestGeminiJson).mockResolvedValueOnce({ recipes: [geminiRecipe] });
    await expect(client.generate(request, catalog)).resolves.toEqual([{ ...base, instructions: "Sơ chế\nNấu chín" }]);
    expect(jest.mocked(requestGeminiJson).mock.calls[0][0].input).toEqual({ count: 1, request: request.request, ...catalog });
    jest.mocked(requestGeminiJson).mockResolvedValueOnce({ recipes: [{ ...geminiRecipe, ingredients: [{ ...generated.ingredients[0], quantity: 0 }] }] });
    await expect(client.generate(request, catalog)).rejects.toThrow("cấu trúc");
    jest.mocked(requestGeminiJson).mockResolvedValueOnce({ recipes: [geminiRecipe] });
    await expect(client.generate({ ...request, count: 2 }, catalog)).rejects.toThrow("số lượng");
  });

  it("puts picked ingredients into the catalog and rejects unknown ones before calling Gemini", async () => {
    const egg = {
      id: "egg", name: "Trứng",
      baseUnit: { id: "piece", name: "quả", type: AttributeTypeEnum.UNIT }, units: [],
    };
    const rice = { id: "rice", name: "Gạo", units: [] };
    const find = jest.fn<() => Promise<object[]>>()
      .mockResolvedValueOnce([egg]).mockResolvedValueOnce([rice, egg]).mockResolvedValueOnce([egg])
      .mockResolvedValueOnce([]);
    Object.assign(DatabaseConfig.manager, { find });
    const model = { generate: jest.fn<RecipeAiClient["generate"]>().mockResolvedValue([generated]) };
    const service = new RecipeAiService(model as unknown as RecipeAiClient);
    await service.generate({ ...request, ingredientIds: ["egg"] });
    expect(model.generate).toHaveBeenCalledWith(expect.anything(), {
      availableIngredients: [{ name: "Trứng", units: ["quả"] }, { name: "Gạo", units: [] }],
      requiredIngredients: ["Trứng"],
    });
    await expect(service.generate({ ...request, ingredientIds: ["gone"] })).rejects.toThrow("không còn tồn tại");
    expect(model.generate).toHaveBeenCalledTimes(1);
  });

  it("maps only unique exact ingredient and unit names and does not write", async () => {
    const find = jest.fn<() => Promise<object[]>>().mockResolvedValue([
      {
        id: "egg", name: "TRỨNG",
        baseUnit: { id: "piece", name: "Quả", type: AttributeTypeEnum.UNIT },
        units: [],
      },
      { id: "onion-1", name: "Hành", units: [] },
      { id: "onion-2", name: "hành", units: [] },
      {
        id: "salt", name: "Muối",
        baseUnit: { id: "g1", name: "gói", type: AttributeTypeEnum.UNIT },
        units: [{ unit: { id: "g2", name: "Gói", type: AttributeTypeEnum.UNIT } }],
      },
    ]);
    Object.assign(DatabaseConfig.manager, { find });
    const model = {
      generate: jest.fn<() => Promise<typeof generated[]>>().mockResolvedValue([{
        ...generated,
        ingredients: [
          generated.ingredients[0],
          { name: "Hành", unit: "quả", quantity: 1, note: "" },
          { name: "Muối", unit: "gói", quantity: 1, note: "" },
          { name: "Chưa có", unit: "kg", quantity: 1, note: "" },
        ],
      }]),
    };
    const service = new RecipeAiService(model as unknown as RecipeAiClient);
    const result = await service.generate(request);
    expect(result[0].ingredients[0]).toMatchObject({
      ingredientMatch: { id: "egg" }, unitMatch: { id: "piece" },
    });
    expect(result[0].ingredients[1]).toMatchObject({ ingredientMatch: null, unitMatch: null });
    expect(result[0].ingredients[2]).toMatchObject({ ingredientMatch: { id: "salt" }, unitMatch: null });
    expect(result[0].ingredients[3]).toMatchObject({ ingredientMatch: null, unitMatch: null });
    expect(find).toHaveBeenCalledTimes(2);
    expect(Object.keys(DatabaseConfig.manager)).toEqual(expect.not.arrayContaining(["save", "update", "insert"]));
    await expect(service.generate({ ...request, geminiConsent: false } as unknown as GenerateRecipeDraftDto)).rejects.toThrow("xác nhận");
    expect(model.generate).toHaveBeenCalledTimes(1);
  });
});

describe("recipe draft route", () => {
  const service = { generate: jest.fn<() => Promise<object[]>>().mockResolvedValue([]) };
  let server: Server;
  let url: string;
  beforeAll(async () => {
    const app = express();
    app.use(express.json(), (req, _res, next) => {
      req.user = { userId: "00000000-0000-4000-8000-000000000001" } as typeof req.user;
      const permissions = (req.header("x-permissions") ?? "").split(",");
      req.permissions = {
        recipe: permissions.includes("recipe") ? ["create"] : [],
        ingredient: permissions.includes("ingredient") ? ["read"] : [],
        ai: permissions.includes("ai") ? ["read"] : [],
      } as typeof req.permissions;
      next();
    }, new RecipeRouter(
      new RecipeController({} as RecipeService),
      new RecipeAiController(service as unknown as RecipeAiService),
    ).getRouter());
    const handleError: ErrorRequestHandler = (error, _req, res, _next) => {
      res.status(error.statusCode || 500).json({ message: error.message });
    };
    app.use(handleError);
    server = app.listen(0, "127.0.0.1");
    await new Promise<void>((resolve) => server.once("listening", resolve));
    url = `http://127.0.0.1:${(server.address() as AddressInfo).port}/ai-drafts`;
  });
  afterAll(async () => {
    if (server) await new Promise<void>((resolve, reject) => server.close((error) => error ? reject(error) : resolve()));
  });

  it("requires all permissions and consent before invoking Gemini", async () => {
    const post = (permissions: string, body: object) => fetch(url, {
      method: "POST", headers: { "content-type": "application/json", "x-permissions": permissions },
      body: JSON.stringify(body),
    });
    expect((await post("recipe,ai", request)).status).toBe(401);
    expect((await post("recipe,ingredient,ai", { ...request, geminiConsent: false })).status).toBe(400);
    const response = await post("recipe,ingredient,ai", request);
    expect(response.status).toBe(200);
    expect(response.headers.get("cache-control")).toBe("no-store");
    expect(service.generate).toHaveBeenCalledTimes(1);
  });
});
