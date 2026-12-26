import { DashboardPage } from "@/modules/dashboard";
import { UnavailablePage } from "@/shared/pages/Private/UnavailablePage";
import { ItemPage } from "@/modules/item";
import { ModifierGroupPage } from "@/modules/modifierGroup";
import { RolePage } from "@/modules/role";
import { StorePage } from "@/modules/store";
import { SettingPage, UserPage } from "@/modules/user";
import { HouseholdPage } from "@/modules/household/HouseholdPage";
import { IngredientPage } from "@/modules/ingredient";
import { ShoppingListPage } from "@/modules/shoppingList/Page";
import { FridgeItemPage } from "@/modules/fridgeItem";

export const desktopPage = {
  DashboardPage,
  UserPage,
  SettingPage,
  RolePage,
  StorePage,

  ModifierGroupPage,
  IngredientPage: IngredientPage,
  ShoppingListPage: ShoppingListPage,
  FridgeItemPage: FridgeItemPage,
  RecipePage: UnavailablePage,
  MealPlanPage: UnavailablePage,
  ReportPage: UnavailablePage,
  ItemPage,
  HouseholdPage,
};
