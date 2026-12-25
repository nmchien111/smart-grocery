import { ShoppingList } from "@/database/models/ShoppingList";
import { BaseSelect } from "@/shared/base/BaseSelect";
import { FindOptionsRelations, FindOptionsSelect } from "typeorm";

export const ShoppingListSelectBasic: FindOptionsSelect<ShoppingList> = {
  ...BaseSelect,

};

export const ShoppingListSelectFull: FindOptionsSelect<ShoppingList> = {
  ...ShoppingListSelectBasic,

};

export const ShoppingListRelations: FindOptionsRelations<ShoppingList> = {

};
