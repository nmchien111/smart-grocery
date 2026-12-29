export const AI_TYPES = {
  AiController: Symbol.for("AiController"),
  AiService: Symbol.for("AiService"),
  AiRouter: Symbol.for("AiRouter"),
  MealPlanAiClient: Symbol.for("MealPlanAiClient"),
  MealPlanAiService: Symbol.for("MealPlanAiService"),
  MealPlanAiRouter: Symbol.for("MealPlanAiRouter"),
  MealPlanAiController: Symbol.for("MealPlanAiController"),
};

export interface SuggestRecipesInput {
  userId: string;
  maxResults?: number;
  mealType?: string;
}

export interface SuggestedDish {
  name: string;
  description: string;
  instructions: string;
  matchedIngredients: string[];
  missingIngredients: string[];
}

export interface SuggestRecipesResult {
  source: "ai" | "fallback";
  suggestions: SuggestedDish[];
}
