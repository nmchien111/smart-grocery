import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { z } from "zod";
import { getData, putData } from "@/shared/api/apiClient";
import { apiEndpoint } from "@/shared/constants/apiEndpoint";
import { ActivityLevelEnum, DietTypeEnum } from "@/shared/constants/enum";
import type { DietaryProfile, DietaryProfileInput } from "./dietaryProfile.model";

const profileSchema = z.object({
  id: z.string().min(1),
  dietType: z.nativeEnum(DietTypeEnum),
  allergies: z.array(z.string()),
  allergiesConfirmed: z.boolean(),
  dislikedIngredients: z.array(z.string()),
  calorieTarget: z.number().int().min(0).max(20000).nullable(),
  heightCm: z.number().nullable(),
  weightKg: z.number().nullable(),
  activityLevel: z.nativeEnum(ActivityLevelEnum).nullable(),
});

const parseProfile = (value: unknown) => {
  const parsed = profileSchema.safeParse(value);
  if (!parsed.success) throw new Error("Dữ liệu hồ sơ ăn uống không hợp lệ");
  return parsed.data;
};

export function useDietaryProfileStore(userId?: string) {
  const queryClient = useQueryClient();
  const queryKey = ["dietary-profile", "mine", userId];
  const query = useQuery({
    queryKey,
    enabled: Boolean(userId),
    gcTime: 0,
    refetchOnWindowFocus: false,
    queryFn: async () => {
      const response = await getData<DietaryProfile | null>(apiEndpoint.dietaryProfile.mine);
      if (response.data === undefined) throw new Error("Không thể tải hồ sơ ăn uống");
      return response.data === null ? null : parseProfile(response.data);
    },
  });

  const mutation = useMutation({
    mutationFn: async (payload: DietaryProfileInput) => {
      if (!userId) throw new Error("Chưa xác định được tài khoản");
      const response = await putData<DietaryProfile>(apiEndpoint.dietaryProfile.mine, payload);
      return parseProfile(response.data);
    },
    onSuccess: (profile) => queryClient.setQueryData(queryKey, profile),
  });

  return { query, mutation };
}

export function useMemberDietaryProfile(viewerId: string, memberId: string) {
  return useQuery({
    queryKey: ["dietary-profile", "member", viewerId, memberId],
    gcTime: 0,
    refetchOnWindowFocus: false,
    queryFn: async () => {
      const response = await getData<DietaryProfile | null>(
        `${apiEndpoint.dietaryProfile.members}/${encodeURIComponent(memberId)}`,
      );
      if (response.data === undefined) throw new Error("Không thể tải hồ sơ ăn uống");
      return response.data === null ? null : parseProfile(response.data);
    },
  });
}

export function useGeminiDietaryConsent(userId: string) {
  const queryClient = useQueryClient();
  const queryKey = ["dietary-profile", "gemini-consent", userId];
  const parseConsent = (value: unknown) => z.object({ consent: z.boolean() }).parse(value);
  const query = useQuery({
    queryKey,
    enabled: Boolean(userId),
    gcTime: 0,
    queryFn: async () => parseConsent((await getData(apiEndpoint.dietaryProfile.geminiConsent)).data),
  });
  const mutation = useMutation({
    mutationFn: async (consent: boolean) =>
      parseConsent((await putData(apiEndpoint.dietaryProfile.geminiConsent, { consent })).data),
    onSuccess: (result) => queryClient.setQueryData(queryKey, result),
  });
  return { query, mutation };
}
