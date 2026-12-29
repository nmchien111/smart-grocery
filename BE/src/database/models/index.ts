import { Attribute } from "./Attribute";
import { File } from "./File";
import { Household } from "./Household";
import { HouseholdLeaveRequest } from "./HouseholdLeaveRequest";
import { HouseholdMember } from "./HouseholdMember";
import { ShoppingList } from "./ShoppingList";
import { ShoppingListItem } from "./ShoppingListItem";
import { Notification } from "./Notification";
import { Role } from "./Role";
import { User } from "./User";
import { UserNotification } from "./UserNotification";
import { Ingredient } from "./Ingredient";
import { Unit } from "./Unit";
import { FridgeItem } from "./FridgeItem";
import { InventoryTransaction } from "./InventoryTransaction";
import { Recipe } from "./Recipe";
import { RecipeIngredient } from "./RecipeIngredient";
import { UserDietaryProfile } from "./UserDietaryProfile";
import { MealPlan } from "./MealPlan";
import { MealPlanItem } from "./MealPlanItem";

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
  Ingredient,
  Unit,
  FridgeItem,
  InventoryTransaction,
  ShoppingListItem,
  ShoppingList,
  Recipe,
  RecipeIngredient,
  UserDietaryProfile,
  MealPlan,
  MealPlanItem,
];
