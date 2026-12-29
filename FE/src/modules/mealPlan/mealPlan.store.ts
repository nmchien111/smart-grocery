import { useMutation, useQueryClient } from "@tanstack/react-query";
import { createBaseStore } from "@/shared/base/createBaseStore";
import {
  MealPlan,
  MealPlanItem,
  MealPlanItemInput,
  MealPlanQuery,
  MealSlotKey,
  AiMealSuggestionRequest,
  AiMealSuggestionResponse,
  MealPlanRequirements,
  MealPlanRequirementsRequest,
  MealPlanShoppingRequest,
} from "./mealPlan.model";
import { apiEndpoint } from "@/shared/constants/apiEndpoint";
import { deleteData, postData, putData } from "@/shared/api/apiClient";
import apiInstance from "@/shared/api/apiInstance";
import type { ApiResponse } from "@/shared/interfaces/api";

export interface ConfirmAiMealPlanPayload {
  weekStart: string;
  includeOwnDietaryProfile: boolean;
  consentedMemberIds: string[];
  items: Array<{
    date: string;
    mealType: MealSlotKey;
    recipeId: string;
    servings: number;
    note?: string | null;
    allergyAcknowledged: true;
  }>;
}

const MEAL_PLAN_QUERY_KEY = "mealPlans";

const baseMealPlanStore = createBaseStore<MealPlan, MealPlanQuery>({
  key: MEAL_PLAN_QUERY_KEY,
  apiUrl: apiEndpoint.mealPlan.base,
  permissionModule: "mealPlan",
});

export function useMealPlanStore(params?: MealPlanQuery, onSuccess?: () => void) {
  const queryClient = useQueryClient();
  const store = baseMealPlanStore(params, onSuccess);

  const invalidateMealPlans = () =>
    queryClient.invalidateQueries({ queryKey: [MEAL_PLAN_QUERY_KEY] });

  const addItemMutation = useMutation({
    mutationFn: async (payload: MealPlanItemInput & { weekStart: string }) => {
      const response = await postData<MealPlanItem>(apiEndpoint.mealPlan.items, payload);
      if (!response.success || !response.data?.id) throw new Error("Không thể xác nhận món đã được thêm");
      return response;
    },
    onSuccess: () => {
      invalidateMealPlans();
      onSuccess?.();
    },
  });

  const updateItemMutation = useMutation({
    mutationFn: async ({ id, ...payload }: Partial<MealPlanItemInput> & { id: string }) => {
      const response = await putData<MealPlanItem>(apiEndpoint.mealPlan.itemById(id), payload);
      if (!response.success || response.data?.id !== id) throw new Error("Không thể xác nhận món đã được cập nhật");
      return response;
    },
    onSuccess: () => {
      invalidateMealPlans();
      onSuccess?.();
    },
  });

  const deleteItemMutation = useMutation({
    mutationFn: (itemId: string) =>
      deleteData<void>(apiEndpoint.mealPlan.itemById(itemId)),
    onSuccess: () => {
      invalidateMealPlans();
      onSuccess?.();
    },
  });

  const suggestAiMutation = useMutation({
    mutationFn: async (payload: AiMealSuggestionRequest) => {
      const res = await apiInstance.post<ApiResponse<AiMealSuggestionResponse>>(
        apiEndpoint.mealPlan.aiSuggest,
        payload,
        { timeout: 75000 },
      );
      return res.data;
    },
  });

  const confirmAiMutation = useMutation({
    mutationFn: (payload: ConfirmAiMealPlanPayload) =>
      postData<MealPlan>(apiEndpoint.mealPlan.aiConfirm, payload),
    onSuccess: () => {
      invalidateMealPlans();
      onSuccess?.();
    },
  });

  const requirementsMutation = useMutation({
    mutationFn: async (payload: MealPlanRequirementsRequest) => {
      const response = await postData<MealPlanRequirements>(apiEndpoint.mealPlan.requirements, payload);
      if (!response.success || !response.data?.revision) throw new Error("Không thể xác nhận kết quả đối chiếu");
      return response.data;
    },
  });

  const shoppingMutation = useMutation({
    mutationFn: async (payload: MealPlanShoppingRequest) => {
      const response = await postData<{ id: string }>(apiEndpoint.mealPlan.requirementsShoppingList, payload);
      if (!response.success || !response.data?.id) throw new Error("Không thể xác nhận danh sách đã được tạo");
      return response.data;
    },
    onSuccess: () => { void queryClient.invalidateQueries({ queryKey: ["shoppingLists"] }); },
  });

  return {
    ...store,
    addItemAsync: addItemMutation.mutateAsync,
    addingItem: addItemMutation.isPending,
    updateItemAsync: updateItemMutation.mutateAsync,
    updatingItem: updateItemMutation.isPending,
    deleteItemAsync: deleteItemMutation.mutateAsync,
    deletingItem: deleteItemMutation.isPending,
    suggestAiAsync: suggestAiMutation.mutateAsync,
    suggestingAi: suggestAiMutation.isPending,
    confirmAiAsync: confirmAiMutation.mutateAsync,
    confirmingAi: confirmAiMutation.isPending,
    checkRequirementsAsync: requirementsMutation.mutateAsync,
    checkingRequirements: requirementsMutation.isPending,
    createShoppingListAsync: shoppingMutation.mutateAsync,
    creatingShoppingList: shoppingMutation.isPending,
  };
}