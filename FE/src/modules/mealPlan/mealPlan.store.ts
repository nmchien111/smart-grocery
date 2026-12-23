import { createBaseStore } from "@/shared/base/createBaseStore";
import { MealPlan, MealPlanQuery } from "./mealPlan.model";
import { apiEndpoint } from "@/shared/constants/apiEndpoint";

export const useMealPlanStore = createBaseStore<MealPlan, MealPlanQuery>({
  key: "mealPlans",
  apiUrl: apiEndpoint.mealPlan.base,
  permissionModule: "mealPlan",
});
