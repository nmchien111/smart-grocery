export const AI_TYPES = {
  AiController: Symbol.for("AiController"),
  AiService: Symbol.for("AiService"),
  AiRouter: Symbol.for("AiRouter"),
};

export interface SuggestRecipesInput {
  userId?: string;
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
