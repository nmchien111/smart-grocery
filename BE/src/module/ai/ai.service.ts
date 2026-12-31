import { injectable } from "inversify";
import { IsNull, MoreThan, MoreThanOrEqual } from "typeorm";
import { DatabaseConfig } from "@/config/database";
import { FridgeItem } from "@/database/models/FridgeItem";
import { HouseholdMember } from "@/database/models/HouseholdMember";
import { getShoppingHouseholdId } from "@/module/shoppingList/shoppingList.access";
import { FridgeItemStatusEnum } from "@/shared/constants/enum";
import { Recipe } from "@/database/models/Recipe";
import { UserDietaryProfile } from "@/database/models/UserDietaryProfile";
import {
  SuggestedDish,
  SuggestRecipesInput,
  SuggestRecipesResult,
} from "./ai.types";

@injectable()
export class AiService {
  async suggestRecipes(
    input: SuggestRecipesInput,
  ): Promise<SuggestRecipesResult> {
    const maxResults = input.maxResults ?? 5;
    const fridgeRepo = DatabaseConfig.getRepository(FridgeItem);
    const dietaryRepo = DatabaseConfig.getRepository(UserDietaryProfile);

    const householdId = await getShoppingHouseholdId(
      DatabaseConfig.manager,
      input.userId,
    );

    const startOfToday = new Date();
    startOfToday.setHours(0, 0, 0, 0);
    const inStock = {
      householdId,
      status: FridgeItemStatusEnum.AVAILABLE,
      quantity: MoreThan(0),
    };
    const fridgeItems = await fridgeRepo.find({
      where: [
        { ...inStock, expiryDate: IsNull() },
        { ...inStock, expiryDate: MoreThanOrEqual(startOfToday) },
      ],
      relations: ["ingredient", "unit"],
    });
    const availableNames = fridgeItems
      .map((item) => item.ingredient?.name)
      .filter((name): name is string => Boolean(name));

    const consented = await DatabaseConfig.manager.findOne(HouseholdMember, {
      where: {
        userId: input.userId,
        householdId,
        leftAt: IsNull(),
        geminiDietaryConsent: true,
      },
      select: { id: true },
    });
    const dietaryProfile = consented
      ? await dietaryRepo.findOne({
          where: { userId: input.userId },
          select: {
            id: true,
            dietType: true,
            allergies: true,
            dislikedIngredients: true,
            calorieTarget: true,
          },
        })
      : null;

    const apiKey = process.env.AI_API_KEY || process.env.OPENAI_API_KEY;
    if (apiKey && availableNames.length > 0) {
      try {
        const aiSuggestions = await this.callLlm(
          apiKey,
          availableNames,
          dietaryProfile,
          input.mealType,
          maxResults,
        );
        if (aiSuggestions.length > 0) {
          return { source: "ai", suggestions: aiSuggestions };
        }
      } catch {
        // Fall through to deterministic DB fallback
      }
    }

    const fallback = await this.fallbackFromRecipes(availableNames, maxResults);
    return { source: "fallback", suggestions: fallback };
  }

  private async callLlm(
    apiKey: string,
    availableIngredients: string[],
    dietaryProfile: UserDietaryProfile | null,
    mealType: string | undefined,
    maxResults: number,
  ): Promise<SuggestedDish[]> {
    const baseUrl =
      process.env.AI_BASE_URL || "https://api.openai.com/v1/chat/completions";
    const model = process.env.AI_MODEL || "gpt-4o-mini";

    const prompt = [
      `Available fridge ingredients: ${availableIngredients.join(", ")}.`,
      dietaryProfile
        ? `User dietary profile: ${JSON.stringify({ ...dietaryProfile, id: undefined })}.`
        : "",
      mealType ? `Meal type: ${mealType}.` : "",
      `Suggest up to ${maxResults} dishes. Return ONLY a JSON array of objects with keys: name, description, instructions, matchedIngredients (string[]), missingIngredients (string[]).`,
    ]
      .filter(Boolean)
      .join("\n");

    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 10000);

    try {
      const response = await fetch(baseUrl, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${apiKey}`,
        },
        body: JSON.stringify({
          model,
          messages: [{ role: "user", content: prompt }],
          temperature: 0.4,
        }),
        signal: controller.signal,
      });

      if (!response.ok) return [];
      const json: any = await response.json();
      const content = json?.choices?.[0]?.message?.content;
      if (!content) return [];

      const parsed = JSON.parse(content);
      return Array.isArray(parsed) ? parsed.slice(0, maxResults) : [];
    } finally {
      clearTimeout(timeout);
    }
  }

  private async fallbackFromRecipes(
    availableNames: string[],
    maxResults: number,
  ): Promise<SuggestedDish[]> {
    const recipeRepo = DatabaseConfig.getRepository(Recipe);
    const recipes = await recipeRepo.find({
      relations: ["ingredients", "ingredients.ingredient"],
      take: 50,
    });

    const availableSet = new Set(availableNames.map((n) => n.toLowerCase()));

    const scored = recipes.map((recipe) => {
      const recipeIngNames = (recipe.ingredients || [])
        .map((ri) => ri.ingredient?.name)
        .filter((n): n is string => Boolean(n));

      const matched = recipeIngNames.filter((n) =>
        availableSet.has(n.toLowerCase()),
      );
      const missing = recipeIngNames.filter(
        (n) => !availableSet.has(n.toLowerCase()),
      );

      return {
        score: matched.length,
        dish: {
          name: recipe.name,
          description: recipe.description || "",
          instructions: recipe.instructions,
          matchedIngredients: matched,
          missingIngredients: missing,
        },
      };
    });

    return scored
      .sort((a, b) => b.score - a.score)
      .slice(0, maxResults)
      .map((s) => s.dish);
  }
}
