import "reflect-metadata";
import { afterEach, beforeEach, describe, expect, it, jest } from "@jest/globals";
import { EntityManager } from "typeorm";
import DatabaseConfig from "@/config/database";
import { HouseholdMember } from "@/database/models/HouseholdMember";
import { UserDietaryProfile } from "@/database/models/UserDietaryProfile";
import { MealPlan } from "@/database/models/MealPlan";
import { Recipe } from "@/database/models/Recipe";
import { FridgeItem } from "@/database/models/FridgeItem";
import { getShoppingHouseholdId } from "@/module/shoppingList/shoppingList.access";
import { MealPlanService } from "@/module/mealPlan/mealPlan.service";
import { DietTypeEnum, MealSlotEnum } from "@/shared/constants/enum";
import { MealPlanAiClient, ModelMealContext } from "./mealPlanAi.client";
import { MealPlanAiService } from "./mealPlanAi.service";
import { ConfirmMealPlanSchema, SuggestMealPlanSchema } from "./mealPlanAi.validator";

jest.mock("@/config/database", () => ({ __esModule: true, default: { manager: {} } }));
jest.mock("@/module/shoppingList/shoppingList.access", () => ({ getShoppingHouseholdId: jest.fn() }));
jest.mock("@/shared/utils/repositoryFactory", () => ({ RepositoryFactory: {} }));

const memberId = "00000000-0000-4000-8000-000000000001";
const recipeId = "00000000-0000-4000-8000-000000000002";
const unknownId = "00000000-0000-4000-8000-000000000003";
const slot = { date: "2026-12-28", mealType: MealSlotEnum.LUNCH, servings: 2 };
const input = {
  weekStart: "2026-12-28", slots: [slot], includeOwnDietaryProfile: false,
  consentedMemberIds: [memberId], includeFridgeContext: false, geminiConsent: true as const,
};
const recipe = {
  id: recipeId, name: "Rau",
  ingredients: [{ id: "ri", ingredient: { id: "ingredient", name: "Rau" } }],
};

describe("meal plan AI validation and consent", () => {
  const findOne = jest.fn<(entity: unknown, options: { where: Record<string, unknown> }) => Promise<object | null>>();
  const find = jest.fn<(entity: unknown) => Promise<object[]>>();
  const client = { suggest: jest.fn<(context: ModelMealContext) => Promise<{ date: string; mealType: MealSlotEnum; recipeId: string }[]>>() };
  const service = new MealPlanAiService(client as unknown as MealPlanAiClient, {} as MealPlanService);

  beforeEach(() => {
    jest.clearAllMocks();
    Object.assign(DatabaseConfig.manager, { findOne, find });
    jest.mocked(getShoppingHouseholdId).mockResolvedValue("household-a");
    findOne.mockImplementation(async (entity, options) => {
      if (entity === HouseholdMember && options.where.householdId === "household-a") return { id: memberId, userId: "member-user" };
      if (entity === MealPlan) return null;
      return null;
    });
    find.mockImplementation(async (entity) => {
      if (entity === Recipe) return [recipe];
      if (entity === UserDietaryProfile) return [{
        id: "profile", dietType: DietTypeEnum.VEGAN, allergies: ["lạc"],
        allergiesConfirmed: true, dislikedIngredients: [],
      }];
      return [];
    });
    client.suggest.mockResolvedValue([{ date: slot.date, mealType: slot.mealType, recipeId }]);
  });

  it("rejects invalid dates, duplicate slots, missing acknowledgement and duplicate consent", () => {
    expect(SuggestMealPlanSchema.safeParse(input).success).toBe(true);
    expect(SuggestMealPlanSchema.safeParse({ ...input, geminiConsent: false }).success).toBe(false);
    expect(SuggestMealPlanSchema.safeParse({ ...input, geminiConsent: undefined }).success).toBe(false);
    expect(SuggestMealPlanSchema.safeParse({ ...input, weekStart: "2026-02-30" }).success).toBe(false);
    expect(SuggestMealPlanSchema.safeParse({ ...input, slots: [slot, slot] }).success).toBe(false);
    expect(SuggestMealPlanSchema.safeParse({ ...input, slots: [{ ...slot, date: "2027-01-04" }] }).success).toBe(false);
    expect(SuggestMealPlanSchema.safeParse({ ...input, consentedMemberIds: [memberId, memberId] }).success).toBe(false);
    expect(ConfirmMealPlanSchema.safeParse({ ...input, items: [{ ...slot, recipeId }] }).success).toBe(false);
    expect(ConfirmMealPlanSchema.safeParse({ ...input, items: [{ ...slot, recipeId, allergyAcknowledged: true }] }).success).toBe(true);
  });

  it("uses only household consent and does not send raw personal allergy data", async () => {
    const result = await service.suggest("user-a", input);
    expect(result.suggestions[0]).toMatchObject({ recipeId, allergyStatus: "unverified" });
    expect(JSON.stringify(client.suggest.mock.calls[0][0])).not.toContain("lạc");
    expect(JSON.stringify(result)).not.toContain("lạc");
    expect(findOne).toHaveBeenCalledWith(HouseholdMember, expect.objectContaining({
      where: expect.objectContaining({ id: memberId, householdId: "household-a", geminiDietaryConsent: true }),
    }));
    expect(JSON.stringify(client.suggest.mock.calls[0][0])).not.toContain("dietTypes");
    expect(JSON.stringify(client.suggest.mock.calls[0][0])).not.toContain("ingredients");
  });

  it("does not return model output after consent is withdrawn", async () => {
    let checks = 0;
    findOne.mockImplementation(async (entity) => {
      if (entity === HouseholdMember) return ++checks === 1 ? { id: memberId, userId: "member-user" } : null;
      return null;
    });
    await expect(service.suggest("user-a", input)).rejects.toThrow("hồ sơ");
    expect(client.suggest).toHaveBeenCalledTimes(1);
  });

  it("rejects invented recipes, repeated slots and cross-household consent", async () => {
    client.suggest.mockResolvedValueOnce([{ date: slot.date, mealType: slot.mealType, recipeId: unknownId }]);
    await expect(service.suggest("user-a", input)).rejects.toThrow("không hợp lệ");
    client.suggest.mockResolvedValueOnce([
      { date: slot.date, mealType: slot.mealType, recipeId },
      { date: slot.date, mealType: slot.mealType, recipeId },
    ]);
    await expect(service.suggest("user-a", { ...input, slots: [slot, { ...slot, date: "2026-12-29" }] }))
      .rejects.toThrow("không hợp lệ");
    findOne.mockImplementation(async () => null);
    await expect(service.suggest("user-a", input)).rejects.toThrow("hồ sơ");
    expect(client.suggest).toHaveBeenCalledTimes(2);
  });

  it("rejects a recipe containing a selected member's known exclusion", async () => {
    find.mockImplementation(async (entity) => {
      if (entity === Recipe) return [{ ...recipe, ingredients: [{ ingredient: { id: "i", name: "Dầu Lạc" } }] }];
      if (entity === UserDietaryProfile) return [{
        id: "profile", dietType: DietTypeEnum.NORMAL, allergies: ["lạc"], allergiesConfirmed: true, dislikedIngredients: [],
      }];
      return [];
    });
    await expect(service.suggest("user-a", input)).rejects.toThrow("Không có công thức");
    expect(client.suggest).not.toHaveBeenCalled();
  });

  it("rechecks consent and current recipes inside the confirmation transaction", async () => {
    const addItemsForUser = jest.fn<(
      userId: string, weekStart: string, items: object[],
      validate: (manager: EntityManager, householdId: string) => Promise<void>,
    ) => Promise<MealPlan>>().mockImplementation(async (_user, _week, _items, validate) => {
      await validate(DatabaseConfig.manager, "household-a");
      return {} as MealPlan;
    });
    const confirmService = new MealPlanAiService(
      client as unknown as MealPlanAiClient,
      { addItemsForUser } as unknown as MealPlanService,
    );
    const body = ConfirmMealPlanSchema.parse({
      ...input, items: [{ ...slot, recipeId, allergyAcknowledged: true }],
    });
    findOne.mockImplementation(async (entity) => entity === HouseholdMember ? null : { id: "user" });
    await expect(confirmService.confirm("user-a", body)).rejects.toThrow("hồ sơ");
    expect(addItemsForUser).toHaveBeenCalledTimes(1);
  });

  it("rejects changes to the selected profile during model inference", async () => {
    let profileReads = 0;
    find.mockImplementation(async (entity) => {
      if (entity === Recipe) return [recipe];
      if (entity === UserDietaryProfile) return [{
        id: "profile", dietType: ++profileReads === 1 ? DietTypeEnum.VEGAN : DietTypeEnum.NORMAL,
        allergies: [], allergiesConfirmed: true, dislikedIngredients: [],
      }];
      return [];
    });
    await expect(service.suggest("user-a", input)).rejects.toThrow("đã thay đổi");
  });

  it("sends only aggregate stock scores and allocates stock across suggestions", async () => {
    const fullRecipe = {
      ...recipe, servings: 2,
      ingredients: [{
        id: "ri", ingredientId: "ingredient", unitId: "unit", quantity: 3,
        ingredient: { id: "ingredient", name: "Rau", baseUnitId: "unit" },
        unit: { id: "unit", name: "bó" },
      }],
    };
    find.mockImplementation(async (entity) => {
      if (entity === Recipe) return [fullRecipe];
      if (entity === FridgeItem) return [{ ingredientId: "ingredient", unitId: "unit", quantity: 4, expiryDate: null }];
      if (entity === UserDietaryProfile) return [{
        id: "profile", dietType: DietTypeEnum.NORMAL, allergies: [], allergiesConfirmed: true, dislikedIngredients: [],
      }];
      return [];
    });
    const secondSlot = { ...slot, date: "2026-12-29" };
    client.suggest.mockResolvedValue([
      { date: secondSlot.date, mealType: secondSlot.mealType, recipeId },
      { date: slot.date, mealType: slot.mealType, recipeId },
    ]);
    const result = await service.suggest("user-a", { ...input, slots: [slot, secondSlot], includeFridgeContext: true });
    expect(result.suggestions[0].inventory?.[0]).toMatchObject({ available: "3", missing: "0", usedWithoutExpiry: true });
    expect(result.suggestions[1].inventory?.[0]).toMatchObject({ available: "1", missing: "2" });
    const modelContext = client.suggest.mock.calls[0][0];
    expect(modelContext.recipes[0].availabilityBySlot?.[`${slot.date}:${slot.mealType}`]).toEqual({ matched: 1, total: 1 });
    expect(JSON.stringify(modelContext)).not.toContain("ingredient");
    expect(JSON.stringify(modelContext)).not.toContain("bó");
  });

  it("does not include optional ingredients in the default stock estimate", async () => {
    const fullRecipe = {
      ...recipe, servings: 2,
      ingredients: [
        { id: "required", ingredientId: "ingredient", unitId: "unit", quantity: 3,
          ingredient: { id: "ingredient", name: "Rau", baseUnitId: "unit" }, unit: { id: "unit", name: "bó" } },
        { id: "optional", ingredientId: "optional", unitId: "unit", quantity: 1, isOptional: true,
          ingredient: { id: "optional", name: "Rau thơm", baseUnitId: "unit" }, unit: { id: "unit", name: "bó" } },
      ],
    };
    find.mockImplementation(async (entity) => {
      if (entity === Recipe) return [fullRecipe];
      if (entity === FridgeItem) return [{ ingredientId: "ingredient", unitId: "unit", quantity: 4, expiryDate: null }];
      if (entity === UserDietaryProfile) return [{
        id: "profile", dietType: DietTypeEnum.NORMAL, allergies: [], allergiesConfirmed: true, dislikedIngredients: [],
      }];
      return [];
    });
    const result = await service.suggest("user-a", { ...input, includeFridgeContext: true });
    expect(result.suggestions[0].inventory).toHaveLength(1);
    expect(result.suggestions[0].inventory?.[0]).toMatchObject({ ingredientName: "Rau", status: "enough" });
    expect(client.suggest.mock.calls[0][0].recipes[0].availabilityBySlot?.[`${slot.date}:${slot.mealType}`])
      .toEqual({ matched: 1, total: 1 });
  });
});

describe("Gemini client boundary", () => {
  const originalKey = process.env.GEMINI_API_KEY;
  const originalModel = process.env.GEMINI_MEAL_PLAN_MODEL;
  const context: ModelMealContext = { slots: [slot], recipes: [], alreadyPlannedRecipeIds: [] };
  const client = new MealPlanAiClient();

  afterEach(() => {
    if (originalKey === undefined) delete process.env.GEMINI_API_KEY;
    else process.env.GEMINI_API_KEY = originalKey;
    if (originalModel === undefined) delete process.env.GEMINI_MEAL_PLAN_MODEL;
    else process.env.GEMINI_MEAL_PLAN_MODEL = originalModel;
    jest.restoreAllMocks();
  });

  it("refuses an invalid model before sending data", async () => {
    process.env.GEMINI_API_KEY = "test-key";
    process.env.GEMINI_MEAL_PLAN_MODEL = "gemini-../invalid";
    const fetchMock = jest.spyOn(global, "fetch");
    await expect(client.suggest(context)).rejects.toThrow("không hợp lệ");
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("disables redirects and validates the model response", async () => {
    process.env.GEMINI_API_KEY = "test-key";
    process.env.GEMINI_MEAL_PLAN_MODEL = "gemini-test";
    const fetchMock = jest.spyOn(global, "fetch").mockResolvedValueOnce(new Response(JSON.stringify({
      candidates: [{ content: { parts: [{ text: JSON.stringify({ suggestions: [{ date: slot.date, mealType: slot.mealType, recipeId }] }) }] } }],
    })));
    await expect(client.suggest(context)).resolves.toHaveLength(1);
    expect(fetchMock).toHaveBeenCalledWith("https://generativelanguage.googleapis.com/v1beta/models/gemini-test:generateContent", expect.objectContaining({ redirect: "error" }));
    const requestBody = fetchMock.mock.calls[0][1]?.body;
    expect(typeof requestBody).toBe("string");
    if (typeof requestBody !== "string") throw new Error("Missing request body");
    expect(JSON.parse(requestBody)).toEqual(expect.objectContaining({
      generationConfig: expect.objectContaining({ responseMimeType: "application/json", responseSchema: expect.any(Object) }),
    }));
    fetchMock.mockResolvedValueOnce(new Response(JSON.stringify({ candidates: [{ content: { parts: [{ text: "{}" }] } }] })));
    await expect(client.suggest(context)).rejects.toThrow("cấu trúc");
    fetchMock.mockResolvedValueOnce(new Response(JSON.stringify({ candidates: [{ content: { parts: [{ text: "```json\n{\"suggestions\":[]}\n```" }] } }] })));
    await expect(client.suggest(context)).rejects.toThrow("không phải JSON");
    fetchMock.mockResolvedValueOnce(new Response(null, { status: 429 }));
    await expect(client.suggest(context)).rejects.toThrow("giới hạn yêu cầu");
    fetchMock.mockResolvedValueOnce(new Response(null, { status: 403 }));
    await expect(client.suggest(context)).rejects.toThrow("API key");
  });

  it("aborts a timed-out request and reports an error", async () => {
    jest.useFakeTimers();
    process.env.GEMINI_API_KEY = "test-key";
    process.env.GEMINI_MEAL_PLAN_MODEL = "gemini-test";
    jest.spyOn(global, "fetch").mockImplementation((_url, options) => new Promise((_resolve, reject) => {
      options?.signal?.addEventListener("abort", () => reject(new Error("aborted")));
    }));
    try {
      const request = client.suggest(context);
      const assertion = expect(request).rejects.toThrow("quá thời gian chờ");
      await jest.advanceTimersByTimeAsync(60000);
      await assertion;
    } finally {
      jest.useRealTimers();
    }
  });

  it.each([400, 401, 403, 404, 429, 500])("reports upstream HTTP %i without exposing its response", async (status) => {
    process.env.GEMINI_API_KEY = "test-key";
    process.env.GEMINI_MEAL_PLAN_MODEL = "gemini-test";
    jest.spyOn(global, "fetch").mockResolvedValueOnce(new Response("private provider response", { status }));
    try {
      await client.suggest(context);
      throw new Error("Expected Gemini request to fail");
    } catch (error) {
      expect(error).toBeInstanceOf(Error);
      if (!(error instanceof Error)) throw error;
      expect(error.message).toContain(`HTTP ${status}`);
      if (status === 404) expect(error.message).toContain("gemini-test");
      expect(error.message).not.toContain("private provider response");
      expect(error.message).not.toContain("test-key");
    }
  });
});
