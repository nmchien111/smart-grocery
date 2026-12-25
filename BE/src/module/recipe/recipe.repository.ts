import {
  BaseRepository,
  IFindPaginationOptions,
} from "@/shared/base/BaseRepository";
import { Recipe } from "@/database/models/Recipe";
import { RecipeSelectFull, RecipeRelations } from "./recipe.select";
import { SelectQueryBuilder } from "typeorm";

export class RecipeRepository extends BaseRepository<Recipe> {
  protected entityClass = Recipe;
  protected selectedFields = RecipeSelectFull;
  protected relations = RecipeRelations;


}
