import { ItemPage } from "@/modules/item";
import { ModifierGroupPage } from "@/modules/modifierGroup";
import { RolePage } from "@/modules/role";
import { StorePage } from "@/modules/store";
import { SettingPage, UserPage } from "@/modules/user";
import { HouseholdPage } from "@/modules/household/HouseholdPage";
import { HouseholdMembersPage } from "@/modules/household/MembersPage";
import { IngredientPage } from "@/modules/ingredient";
import { ShoppingListPage } from "@/modules/shoppingList/Page";
import { FridgeItemPage } from "@/modules/fridgeItem";
import { InventoryTransactionPage } from "@/modules/inventoryTransaction/Page";
import { RecipePage } from "@/modules/recipe/Page";
import { ProfilePage } from "@/modules/user/ProfilePage";
import { DietaryProfilePage } from "@/modules/dietaryProfile";
import { MealPlanPage } from "@/modules/mealPlan/Page";
import { ReportPage } from "@/modules/report/Page";
import { HomePage } from "@/modules/dashboard/pages/HomePage";

export const desktopPage = {
  HomePage,
  UserPage,
  SettingPage,
  ProfilePage,
  DietaryProfilePage,
  RolePage,
  StorePage,

  ModifierGroupPage,
  IngredientPage: IngredientPage,
  ShoppingListPage: ShoppingListPage,
  FridgeItemPage: FridgeItemPage,
  InventoryTransactionPage: InventoryTransactionPage,
  RecipePage,
  MealPlanPage: MealPlanPage,
  ReportPage,
  ItemPage,
  HouseholdPage,
  HouseholdMembersPage,
};
