import { Entity } from "@/shared/base/entity";
import { ApiRequestQuery } from "@/shared/interfaces/api";
import { Attribute } from "../attribute";

export interface MealPlanQuery extends ApiRequestQuery {
  moreQuery?: any;
}

export interface ExtraUnit extends Entity {
  mealPlanId: string;
  mealPlan: MealPlan | null;

  unitId: string;
  unit: Attribute | null;

  conversionRate: number;

  defaultCostPerUnit: number;
}

export interface MealPlan extends Entity {
  name: string;

  categoryId: string | null;

  defaultUnitId: string;

  defaultShelfLifeDays: number | null;
  storageTip: string | null;

  isVerified: boolean;

  category?: Attribute | null;

  // defaultUnit?: Unit;
}
