import {
  BaseRepository,
  IFindPaginationOptions,
} from "@/shared/base/BaseRepository";
import { Ingredient } from "@/database/models/Ingredient";
import { IngredientSelectFull, IngredientRelations } from "./ingredient.select";
import { SelectQueryBuilder } from "typeorm";

export class IngredientRepository extends BaseRepository<Ingredient> {
  protected entityClass = Ingredient;
  protected selectedFields = IngredientSelectFull;
  protected relations = IngredientRelations;


}
