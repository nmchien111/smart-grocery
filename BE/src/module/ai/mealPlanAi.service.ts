import { inject, injectable } from "inversify";
import { In } from "typeorm";
import DatabaseConfig from "@/config/database";
import { MealPlan } from "@/database/models/MealPlan";
import { MealPlanItem } from "@/database/models/MealPlanItem";
import { Recipe } from "@/database/models/Recipe";
import { getShoppingHouseholdId } from "@/module/shoppingList/shoppingList.access";
import { MealPlanService } from "@/module/mealPlan/mealPlan.service";
import { MEAL_PLAN_TYPES } from "@/module/mealPlan/mealPlan.types";
import { ConflictError, ForbiddenError, ServiceUnavailableError } from "@/shared/types/errors";
import { MealPlanAiClient, ModelMealContext } from "./mealPlanAi.client";
import { getDietaryConstraints, getRecipesByIds, recipeAllowed, recipeContextSelect } from "./mealPlanAi.context";
import { allocateRecipe, copyInventory, loadInventory, type Inventory } from "./mealPlanAi.inventory";
import { ConfirmMealPlanDto, SuggestMealPlanDto } from "./mealPlanAi.validator";
import { AI_TYPES } from "./ai.types";

const safetyWarning = "Chưa thể xác minh an toàn dị ứng hoặc sự phù hợp chế độ ăn; hãy tự kiểm tra thành phần trước khi dùng.";

function allocateRequiredRecipe(recipe: Recipe, servings: number, date: string, inventory: Inventory) {
  const required = recipe.ingredients?.filter((entry) => !entry.isOptional);
  if (recipe.ingredients?.length && !required?.length) return [];
  return allocateRecipe(Object.assign(new Recipe(), recipe, { ingredients: required }), servings, date, inventory);
}

@injectable()
export class MealPlanAiService {
  constructor(
    @inject(AI_TYPES.MealPlanAiClient) private client: MealPlanAiClient,
    @inject(MEAL_PLAN_TYPES.MealPlanService) private mealPlans: MealPlanService,
  ) {}

  async suggest(userId: string, input: SuggestMealPlanDto) {
    if (input.geminiConsent !== true) throw new ForbiddenError("Cần xác nhận gửi dữ liệu tới Gemini");
    const manager = DatabaseConfig.manager;
    const householdId = await getShoppingHouseholdId(manager, userId);
    const constraints = await getDietaryConstraints(manager, userId, householdId, input);
    const recipes = await manager.find(Recipe, {
      select: recipeContextSelect,
      relations: { ingredients: { ingredient: true, unit: true } },
      order: { name: "ASC", id: "ASC" },
      take: 100,
    });
    const candidates = recipes.filter((recipe) => recipeAllowed(recipe, constraints));
    if (!candidates.length) throw new ConflictError("Không có công thức phù hợp trong 100 công thức được xét");

    const existing = await manager.findOne(MealPlan, {
      where: { householdId, startDate: input.weekStart },
      select: { id: true },
    });
    const plannedItems = existing ? await manager.find(MealPlanItem, {
      where: { mealPlanId: existing.id, recipeId: In(candidates.map((recipe) => recipe.id)) },
      select: { recipeId: true },
      order: { id: "ASC" },
      take: 1000,
    }) : [];
    const context: ModelMealContext = {
      slots: input.slots,
      recipes: candidates.map((recipe) => ({
        id: recipe.id,
        name: recipe.name,
      })),
      alreadyPlannedRecipeIds: [...new Set(plannedItems.map((item) => item.recipeId))],
    };

    if (input.includeFridgeContext) {
      const inventory = await loadInventory(manager, householdId, candidates);
      for (const [index, recipe] of candidates.entries()) {
        context.recipes[index].availabilityBySlot = Object.fromEntries(input.slots.map((slot) => {
          const availability = allocateRequiredRecipe(recipe, slot.servings, slot.date, copyInventory(inventory));
          return [`${slot.date}:${slot.mealType}`, {
            matched: availability.filter((item) => item.status === "enough").length,
            total: availability.length,
          }];
        }));
      }
    }

    const suggestions = await this.client.suggest(context);
    const slots = new Map(input.slots.map((slot) => [`${slot.date}:${slot.mealType}`, slot]));
    const candidateIds = new Set(candidates.map((recipe) => recipe.id));
    const seen = new Set<string>();
    if (suggestions.length !== input.slots.length) {
      throw new ServiceUnavailableError("AI không trả đủ các bữa được yêu cầu");
    }
    for (const suggestion of suggestions) {
      const key = `${suggestion.date}:${suggestion.mealType}`;
      if (!slots.has(key) || seen.has(key) || !candidateIds.has(suggestion.recipeId)) {
        throw new ServiceUnavailableError("AI trả về gợi ý không hợp lệ");
      }
      seen.add(key);
    }

    const currentHousehold = await getShoppingHouseholdId(manager, userId);
    if (currentHousehold !== householdId) throw new ConflictError("Gia đình đã thay đổi; vui lòng thử lại");
    const currentConstraints = await getDietaryConstraints(manager, userId, householdId, input);
    if (JSON.stringify(currentConstraints) !== JSON.stringify(constraints)) {
      throw new ConflictError("Dữ liệu hồ sơ đã thay đổi; vui lòng gợi ý lại");
    }
    const currentRecipes = await getRecipesByIds(manager, suggestions.map((item) => item.recipeId));
    if (currentRecipes.some((recipe) => !recipeAllowed(recipe, currentConstraints))) {
      throw new ConflictError("Dữ liệu công thức hoặc hồ sơ đã thay đổi; vui lòng gợi ý lại");
    }
    const currentById = new Map(currentRecipes.map((recipe) => [recipe.id, recipe]));
    const globalWarnings = [
      safetyWarning,
      "Hồ sơ có thể chưa đầy đủ hoặc chưa xác nhận dị ứng.",
      "Chế độ ăn và dinh dưỡng chưa được tự động xác minh; hãy kiểm tra thủ công.",
      "Chỉ xét tối đa 100 công thức đầu tiên theo tên.",
      "Chỉ xét tối đa 1000 món đã lên lịch thuộc các công thức được chọn.",
    ];
    if (input.includeFridgeContext) {
      globalWarnings.push(
        "Tồn kho chỉ là ước tính, không được đặt trước; chưa trừ các món đã lên lịch khác.",
        "Lô không có hạn được tính là khả dụng và được cảnh báo; hãy kiểm tra trước khi sử dụng.",
        "Tồn được phân bổ lần lượt theo ngày và thứ tự sáng, trưa, tối, phụ; hạn dùng so theo ngày UTC.",
      );
    }
    const inventory = input.includeFridgeContext ? await loadInventory(manager, householdId, currentRecipes) : null;
    const mealOrder: Record<string, number> = { breakfast: 0, lunch: 1, dinner: 2, snack: 3 };
    const orderedSuggestions = [...suggestions].sort((a, b) =>
      a.date.localeCompare(b.date) || mealOrder[a.mealType] - mealOrder[b.mealType]);
    return {
      weekStart: input.weekStart,
      suggestions: orderedSuggestions.map((item, index) => {
        const slot = slots.get(`${item.date}:${item.mealType}`);
        const recipe = currentById.get(item.recipeId);
        if (!slot || !recipe) throw new ConflictError("Dữ liệu gợi ý đã thay đổi");
        return {
          tempId: `${index}-${item.date}-${item.mealType}`,
          date: item.date,
          mealType: item.mealType,
          recipeId: item.recipeId,
          recipeName: recipe.name,
          servings: slot.servings,
          note: null,
          allergyStatus: "unverified" as const,
          allergyWarnings: [safetyWarning],
          inventory: inventory ? allocateRequiredRecipe(recipe, slot.servings, item.date, inventory) : null,
        };
      }),
      globalWarnings,
    };
  }

  async confirm(userId: string, input: ConfirmMealPlanDto) {
    return this.mealPlans.addItemsForUser(
      userId,
      input.weekStart,
      input.items,
      async (manager, householdId) => {
        const constraints = await getDietaryConstraints(manager, userId, householdId, input, true);
        const recipes = await getRecipesByIds(manager, input.items.map((item) => item.recipeId));
        if (recipes.some((recipe) => !recipeAllowed(recipe, constraints))) {
          throw new ConflictError("Công thức không còn phù hợp với hồ sơ đã chọn; vui lòng gợi ý lại");
        }
      },
    );
  }
}
