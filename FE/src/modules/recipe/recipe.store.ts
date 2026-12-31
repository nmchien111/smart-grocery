import { createBaseStore } from "@/shared/base/createBaseStore";
import { Recipe, RecipeQuery } from "./recipe.model";
import { apiEndpoint } from "@/shared/constants/apiEndpoint";
import { getData } from "@/shared/api/apiClient";
import { useGlobalData } from "@/shared/hooks/useGlobalData";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { z } from "zod";
import apiInstance from "@/shared/api/apiInstance";
import type { ApiResponse } from "@/shared/interfaces/api";
import type { RecipeForm } from "./components/AddUpdateModal";

export const useRecipeStore = createBaseStore<Recipe, RecipeQuery>({
  key: "recipes",
  apiUrl: apiEndpoint.recipe.base,
  permissionModule: "recipe",
});

export function useRecipeDetail(id: string | undefined, enabled: boolean) {
  const { info } = useGlobalData();
  return useQuery({
    queryKey: ["recipes", "detail", info?.id, id],
    enabled: enabled && !!info?.id && !!id,
    queryFn: async () => {
      if (!id) throw new Error("Thiếu ID công thức");
      const response = await getData<Recipe>(`${apiEndpoint.recipe.base}/${encodeURIComponent(id)}`);
      if (!response.data || !Array.isArray(response.data.ingredients)) {
        throw new Error("Không thể đọc chi tiết công thức");
      }
      return response.data;
    },
  });
}

const matchSchema = z.object({ id: z.string().uuid(), name: z.string() }).nullable();
const generatedRecipeSchema = z.object({
  name: z.string().min(1),
  description: z.string(),
  instructions: z.string().min(1),
  prepTimeMinutes: z.number().int().min(0),
  cookTimeMinutes: z.number().int().min(0),
  servings: z.number().int().min(1),
  ingredients: z.array(z.object({
    name: z.string().min(1),
    unit: z.string().min(1),
    quantity: z.number().positive(),
    note: z.string(),
    ingredientMatch: matchSchema,
    unitMatch: matchSchema,
  })).min(1),
});

export type GeneratedRecipeDraft = z.infer<typeof generatedRecipeSchema>;

export function useRecipeAiDrafts() {
  const queryClient = useQueryClient();
  const generate = useMutation({
    mutationFn: async (payload: { count: number; request: string; ingredientIds: string[]; geminiConsent: true }) => {
      const response = await apiInstance.post<ApiResponse<unknown>>(apiEndpoint.recipe.aiDrafts, payload, { timeout: 135000 });
      const drafts = z.array(generatedRecipeSchema).min(1).max(10).parse(response.data.data);
      if (drafts.length !== payload.count) throw new Error("Số lượng bản nháp không đúng yêu cầu");
      return drafts;
    },
  });
  const save = useMutation({
    mutationFn: async (payload: RecipeForm) => {
      const response = await apiInstance.post<ApiResponse<Recipe>>(apiEndpoint.recipe.base, payload, { timeout: 30000 });
      if (!response.data.success || !response.data.data?.id) {
        throw new Error("Không thể xác nhận kết quả lưu");
      }
      return response.data.data;
    },
  });
  return {
    generateDraftsAsync: generate.mutateAsync,
    generatingDrafts: generate.isPending,
    saveDraftAsync: save.mutateAsync,
    refreshRecipes: () => queryClient.invalidateQueries({ queryKey: ["recipes"] }),
  };
}
