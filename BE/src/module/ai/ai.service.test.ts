import { DatabaseConfig } from "@/config/database";
import { AiService } from "./ai.service";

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
    const fridgeFind = jest.fn().mockResolvedValue([
      { ingredient: { name: "Egg" } },
      { ingredient: { name: "Tomato" } },
    ]);
    const dietaryFindOne = jest.fn().mockResolvedValue(null);
    const recipeFind = jest.fn().mockResolvedValue([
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

    (DatabaseConfig.getRepository as jest.Mock).mockImplementation((entity) => {
      if (entity.name === "FridgeItem") return { find: fridgeFind };
      if (entity.name === "UserDietaryProfile") return { findOne: dietaryFindOne };
      if (entity.name === "Recipe") return { find: recipeFind };
      return {};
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
