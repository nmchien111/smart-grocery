import { Entity } from "@/shared/base/entity";
import { ApiRequestQuery } from "@/shared/interfaces/api";
import { Household } from "../household/household.model";

export type MealSlotKey = "breakfast" | "lunch" | "dinner" | "snack";

export type AllergyCheckStatus = "clear" | "warning" | "unverified";

export interface MealPlanQuery extends ApiRequestQuery {
  weekStart?: string;
  moreQuery?: Record<string, unknown>;
}

export interface RecipeSnapshot {
  id: string;
  name: string;
}

export interface MealPlanItem extends Entity {
  mealPlanId: string;
  recipeId: string;
  date: string; // YYYY-MM-DD
  mealType: MealSlotKey | string;
  servings: number;
  recipe?: RecipeSnapshot | null;
}

export interface MealPlan extends Entity {
  name: string;
  householdId: string | null;
  startDate: string; // YYYY-MM-DD
  endDate: string; // YYYY-MM-DD
  household?: Household | null;
  items?: MealPlanItem[];
}

export interface MealPlanItemInput {
  recipeId: string;
  date: string;
  mealType: MealSlotKey;
  servings?: number;
  note?: string | null;
}

export interface MealPlanRequirementsRequest {
  weekStart: string;
  itemIds: string[];
  optionalIngredientIds: string[];
}

export interface MealPlanRequirements {
  revision: string;
  incomplete: boolean;
  warnings: string[];
  optional: Array<{ id: string; recipeName: string; ingredientName: string }>;
  lines: Array<{
    ingredientId: string;
    name: string;
    unitId: string;
    unitName: string;
    required: string | null;
    available: string | null;
    missing: string | null;
    suggestedQuantity: string | null;
    status: "enough" | "missing" | "unknown";
    usedWithoutExpiry: boolean;
    existing: Array<{
      id: string;
      listId: string;
      listName: string;
      quantity: string;
      unitName: string;
      isPurchased: boolean;
    }>;
  }>;
}

export interface MealPlanShoppingRequest extends MealPlanRequirementsRequest {
  requestId: string;
  revision: string;
  name: string;
  shoppingDate: string;
  items: Array<{ ingredientId: string; quantity: number }>;
}

export interface UpdateMealPlanItemRequest {
  recipeId?: string;
  date?: string;
  mealType?: MealSlotKey;
  servings?: number;
  note?: string | null;
}

export interface CreateMealPlanRequest {
  name: string;
  householdId?: string | null;
  startDate: string;
  endDate: string;
  note?: string | null;
  items?: MealPlanItemInput[];
}

export interface UpdateMealPlanRequest {
  name?: string;
  householdId?: string | null;
  startDate?: string;
  endDate?: string;
  note?: string | null;
  items?: MealPlanItemInput[];
}

export interface MealSlotOption {
  value: MealSlotKey;
  label: string;
}

export const MEAL_SLOT_STYLES: Record<MealSlotKey, { icon: string; tone: string }> = {
  breakfast: { icon: "solar:sunrise-linear", tone: "bg-amber-500" },
  lunch: { icon: "solar:sun-2-linear", tone: "bg-sky-600" },
  dinner: { icon: "solar:moon-linear", tone: "bg-violet-600" },
  snack: { icon: "solar:cup-hot-linear", tone: "bg-rose-500" },
};

export const MEAL_SLOT_OPTIONS: MealSlotOption[] = [
  { value: "breakfast", label: "Sáng" },
  { value: "lunch", label: "Trưa" },
  { value: "dinner", label: "Tối" },
  { value: "snack", label: "Phụ" },
];

export interface AiMealSuggestionRequest {
  weekStart: string; // YYYY-MM-DD (Thứ Hai)
  geminiConsent: true;
  slots: Array<{
    date: string;
    mealType: MealSlotKey;
    servings: number;
  }>;
  includeOwnDietaryProfile: boolean;
  consentedMemberIds: string[]; // Chỉ ID thành viên đã đồng ý chia sẻ
  includeFridgeContext?: boolean;
}

export interface AiMealSuggestionItem {
  tempId: string;
  date: string;
  mealType: MealSlotKey;
  recipeId: string;
  recipeName: string;
  servings: number;
  note: string | null;
  reason?: string;
  allergyStatus: AllergyCheckStatus;
  allergyWarnings: string[];
  inventory: Array<{
    ingredientName: string;
    unitName: string | null;
    required: string | null;
    available: string | null;
    missing: string | null;
    status: "enough" | "missing" | "unknown";
    usedWithoutExpiry: boolean;
  }> | null;
}

export interface AiMealSuggestionResponse {
  weekStart: string;
  suggestions: AiMealSuggestionItem[];
  globalWarnings: string[];
}

export interface ConfirmAiMealPlanItemInput {
  date: string;
  mealType: MealSlotKey;
  recipeId: string;
  servings: number;
  note?: string | null;
  allergyAcknowledged: true;
}

export interface ConfirmAiMealPlanRequest {
  weekStart: string;
  includeOwnDietaryProfile: boolean;
  consentedMemberIds: string[];
  items: ConfirmAiMealPlanItemInput[];
}
