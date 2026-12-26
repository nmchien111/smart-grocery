import { ShoppingList } from "@/database/models/ShoppingList";
import { BaseSelect } from "@/shared/base/BaseSelect";
import { FindOptionsRelations, FindOptionsSelect } from "typeorm";

export const ShoppingListSelectBasic: FindOptionsSelect<ShoppingList> = {
  ...BaseSelect,
  name: true,
  description: true,
  status: true,
};

export const ShoppingListSelectFull: FindOptionsSelect<ShoppingList> = {
  ...ShoppingListSelectBasic,
  houseHold: {
    name: true,
    members: {
      id: true,
    },
  },
  shoppingListItems: {
    id: true,
    fridgeItems: {
      id: true,
    },
  },
};

export const ShoppingListRelations: FindOptionsRelations<ShoppingList> = {
  houseHold: true,
  shoppingListItems: true,
};
