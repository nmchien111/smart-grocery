import { FridgeItem } from "@/database/models/FridgeItem";
import { ShoppingList } from "@/database/models/ShoppingList";
import { ShoppingListItem } from "@/database/models/ShoppingListItem";
import { BaseSelect } from "@/shared/base/BaseSelect";
import { FindOptionsRelations, FindOptionsSelect } from "typeorm";

export const ShoppingListItemSelect: FindOptionsSelect<ShoppingListItem> = {
  id: true,
  shoppingListId: true,
  ingredientId: true,
  unitId: true,
  quantity: true,
  totalPrice: true,
  isPurchased: true,
  createdAt: true,
  updatedAt: true,
  ingredient: {
    id: true,
    name: true,
  },
  unit: {
    id: true,
    name: true,
  },
  fridgeItems: {
    id: true,
    householdId: true,
    shoppingListItemId: true,
    ingredientId: true,
    unitId: true,
    quantity: true,
    price: true,
    expiryDate: true,
    location: true,
    status: true,
    createdAt: true,
    updatedAt: true,
    ingredient: {
      id: true,
      name: true,
    },
    unit: {
      id: true,
      name: true,
    },
  },
};

export const ShoppingListSelectBasic: FindOptionsSelect<ShoppingList> = {
  ...BaseSelect,
  name: true,
  description: true,
  status: true,
  totalAmount: true,
  shoppingDate: true,
  householdId: true,
};

export const ShoppingListSelectFull: FindOptionsSelect<ShoppingList> = {
  ...ShoppingListSelectBasic,
  houseHold: {
    id: true,
    name: true,
    members: {
      id: true,
    },
  },
  shoppingListItems: ShoppingListItemSelect,
};

export const ShoppingListRelations: FindOptionsRelations<ShoppingList> = {
  houseHold: true,
  shoppingListItems: {
    ingredient: true,
    unit: true,
    fridgeItems: {
      ingredient: true,
      unit: true,
    },
  },
};
