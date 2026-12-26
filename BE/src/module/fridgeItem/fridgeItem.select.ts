import { FridgeItem } from "@/database/models/FridgeItem";
import { BaseSelect } from "@/shared/base/BaseSelect";
import { FindOptionsRelations, FindOptionsSelect } from "typeorm";

export const FridgeItemSelectBasic: FindOptionsSelect<FridgeItem> = {
  ...BaseSelect,
  householdId: true,
  ingredientId: true,
  unitId: true,
  shoppingListItemId: true,
  quantity: true,
  expiryDate: true,
  location: true,
  price: true,
};

export const FridgeItemSelectFull: FindOptionsSelect<FridgeItem> = {
  ...FridgeItemSelectBasic,
  ingredient: {
    id: true,
    name: true,
  },
  unit: {
    id: true,
    name: true,
  },
  household: {
    id: true,
    name: true,
  },
  shoppingListItem: {
    id: true,
    shoppingListId: true,
  },
};

export const FridgeItemRelations: FindOptionsRelations<FridgeItem> = {
  household: true,
  ingredient: true,
  unit: true,
  shoppingListItem: true,
};
