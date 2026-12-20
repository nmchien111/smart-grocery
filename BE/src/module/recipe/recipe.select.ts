import { Recipe } from "@/database/models/Recipe";
import { BaseSelect } from "@/shared/base/BaseSelect";
import { FindOptionsRelations, FindOptionsSelect } from "typeorm";

export const RecipeSelectBasic: FindOptionsSelect<Recipe> = {
  ...BaseSelect,

};

export const RecipeSelectFull: FindOptionsSelect<Recipe> = {
  ...RecipeSelectBasic,

};

export const RecipeRelations: FindOptionsRelations<Recipe> = {

};
