import { AddUpdateAreaPage, AreaPage } from "@/modules/area";
import { DashboardPage } from "@/modules/dashboard";
import { UnavailablePage } from "@/shared/pages/Private/UnavailablePage";
import { ItemPage } from "@/modules/item";
import { ModifierGroupPage } from "@/modules/modifierGroup";
import { RolePage } from "@/modules/role";
import { StorePage } from "@/modules/store";
import { SettingPage, UserPage } from "@/modules/user";
import { HouseholdPage } from "@/modules/household/HouseholdPage";

export const desktopPage = {
  DashboardPage,
  UserPage,
  SettingPage,
  RolePage,
  StorePage,
  AreaPage,
  AddUpdateAreaPage,

  ModifierGroupPage,
  IngredientPage: UnavailablePage,
  ShoppingListPage: UnavailablePage,
  FridgeItemPage: UnavailablePage,
  RecipePage: UnavailablePage,
  MealPlanPage: UnavailablePage,
  ReportPage: UnavailablePage,
  ItemPage,
  HouseholdPage,
};
