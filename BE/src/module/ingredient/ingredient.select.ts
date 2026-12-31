import { Ingredient } from "@/database/models/Ingredient";
import { BaseSelect } from "@/shared/base/BaseSelect";
import { FindOptionsRelations, FindOptionsSelect } from "typeorm";

export const IngredientSelectBasic: FindOptionsSelect<Ingredient> = {
  ...BaseSelect,
  name: true,
  categoryId: true,
  baseUnitId: true,
  defaultShelfLifeDays: true,
  storageTip: true,
  isVerified: true,
};

export const IngredientSelectFull: FindOptionsSelect<Ingredient> = {
  ...IngredientSelectBasic,
  baseUnit: {
    id: true,
    name: true,
  },
  category: {
    id: true,
    name: true,
  },
  units: {
    id: true,
    unitId: true,
    conversionRate: true,
    unit: { id: true, name: true, type: true },
  },
};

export const IngredientRelations: FindOptionsRelations<Ingredient> = {
  baseUnit: true,
  category: true,
  units: { unit: true },
};
