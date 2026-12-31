import {
  BaseRepository,
  IFindPaginationOptions,
} from "@/shared/base/BaseRepository";
import { ShoppingList } from "@/database/models/ShoppingList";
import { ShoppingListSelectFull, ShoppingListRelations } from "./shoppingList.select";
import { SelectQueryBuilder } from "typeorm";

export class ShoppingListRepository extends BaseRepository<ShoppingList> {
  protected entityClass = ShoppingList;
  protected selectedFields = ShoppingListSelectFull;
  protected relations = ShoppingListRelations;


}
