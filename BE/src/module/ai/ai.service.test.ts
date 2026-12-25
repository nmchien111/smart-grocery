import { afterAll, beforeEach, describe, expect, it, jest } from "@jest/globals";
import { DatabaseConfig } from "@/config/database";
import { AiService } from "./ai.service";
import { FridgeItem } from "@/database/models/FridgeItem";
import { UserDietaryProfile } from "@/database/models/UserDietaryProfile";
import { Recipe } from "@/database/models/Recipe";

jest.mock("@/config/database", () => ({
  DatabaseConfig: {
    getRepository: jest.fn(),
  },
}));

describe("AiService", () => {
  const originalEnv = process.env;

  beforeEach(() => {
    jest.resetAllMocks();
    process.env = { ...originalEnv };
    delete process.env.AI_API_KEY;
    delete process.env.OPENAI_API_KEY;
  });

  afterAll(() => {
    process.env = originalEnv;
  });

  it("falls back to DB recipes when AI_API_KEY is not configured", async () => {
    const fridgeFind = jest.fn<() => Promise<unknown[]>>().mockResolvedValue([
      { ingredient: { name: "Egg" } },
      { ingredient: { name: "Tomato" } },
    ]);
    const dietaryFindOne = jest.fn<() => Promise<null>>().mockResolvedValue(null);
    const recipeFind = jest.fn<() => Promise<unknown[]>>().mockResolvedValue([
      {
        name: "Tomato Omelette",
        description: "Quick egg dish",
        instructions: "Beat eggs and cook with tomatoes.",
        ingredients: [
          { ingredient: { name: "Egg" } },
          { ingredient: { name: "Tomato" } },
          { ingredient: { name: "Salt" } },
        ],
      },
    ]);

    jest.mocked(DatabaseConfig.getRepository).mockImplementation((entity) => {
      if (entity === FridgeItem) return { find: fridgeFind } as never;
      if (entity === UserDietaryProfile) return { findOne: dietaryFindOne } as never;
      if (entity === Recipe) return { find: recipeFind } as never;
      return {} as never;
    });

    const service = new AiService();
    const result = await service.suggestRecipes({ userId: "user-1", maxResults: 3 });

    expect(result.source).toBe("fallback");
    expect(result.suggestions).toHaveLength(1);
    expect(result.suggestions[0].name).toBe("Tomato Omelette");
    expect(result.suggestions[0].matchedIngredients).toEqual(["Egg", "Tomato"]);
    expect(result.suggestions[0].missingIngredients).toEqual(["Salt"]);
  });
});
