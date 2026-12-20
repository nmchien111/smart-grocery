import { Ingredient } from "@/database/models/Ingredient";
import { BaseSelect } from "@/shared/base/BaseSelect";
import { FindOptionsRelations, FindOptionsSelect } from "typeorm";

export const IngredientSelectBasic: FindOptionsSelect<Ingredient> = {
  ...BaseSelect,

};

export const IngredientSelectFull: FindOptionsSelect<Ingredient> = {
  ...IngredientSelectBasic,

};

export const IngredientRelations: FindOptionsRelations<Ingredient> = {

};
