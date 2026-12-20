import { Attribute } from "./Attribute";
import { File } from "./File";
import { Household } from "./Household";
import { HouseholdLeaveRequest } from "./HouseholdLeaveRequest";
import { HouseholdMember } from "./HouseholdMember";
import { Notification } from "./Notification";
import { Role } from "./Role";
import { User } from "./User";
import { UserNotification } from "./UserNotification";
import { ShoppingList } from "./ShoppingList";
import { ShoppingListItem } from "./ShoppingListItem";
import { Ingredient } from "./Ingredient";
import { Unit } from "./Unit";
import { FridgeItem } from "./FridgeItem";
import { Recipe } from "./Recipe";
import { RecipeIngredient } from "./RecipeIngredient";
import { MealPlan } from "./MealPlan";
import { MealPlanItem } from "./MealPlanItem";
import { InventoryTransaction } from "./InventoryTransaction";

export class ColumnNumericTransformer {
  to(value: number): number {
    return value;
  }
  from(value: string): number {
    return parseFloat(value);
  }
}

export const entities = [
  User,
  Role,
  File,
  Notification,
  UserNotification,
  Attribute,
  Household,
  HouseholdMember,
  HouseholdLeaveRequest,
  ShoppingList,
  ShoppingListItem,
  Ingredient,
  Unit,
  FridgeItem,
  Recipe,
  RecipeIngredient,
  MealPlan,
  MealPlanItem,
  InventoryTransaction,
];
