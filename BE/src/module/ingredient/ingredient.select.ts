import { Ingredient } from "@/database/models/Ingredient";
import { BaseSelect } from "@/shared/base/BaseSelect";
import { FindOptionsRelations, FindOptionsSelect } from "typeorm";

export const IngredientSelectBasic: FindOptionsSelect<Ingredient> = {
  ...BaseSelect,
  name: true,
  categoryId: true,
  defaultUnitId: true,
  defaultShelfLifeDays: true,
  storageTip: true,
  isVerified: true,
};

export const IngredientSelectFull: FindOptionsSelect<Ingredient> = {
  ...IngredientSelectBasic,
  defaultUnit: {
    id: true,
    code: true,
    name: true,
  },
};

export const IngredientRelations: FindOptionsRelations<Ingredient> = {
  defaultUnit: true,
};
