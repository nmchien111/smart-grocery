import {
  BaseRepository,
  IFindPaginationOptions,
} from "@/shared/base/BaseRepository";
import { Recipe } from "@/database/models/Recipe";
import { RecipeSelectBasic, RecipeSelectFull, RecipeRelations } from "./recipe.select";
import { SelectQueryBuilder } from "typeorm";

export class RecipeRepository extends BaseRepository<Recipe> {
  protected entityClass = Recipe;
  protected enableFileAttachment = false;
  protected selectedFields = RecipeSelectFull;
  protected selectedFieldsForList = RecipeSelectBasic;
  protected relations = RecipeRelations;
  protected relationsForList = {};
}
