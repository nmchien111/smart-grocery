import { privateRoutesName, publicRoutesName } from "../constants/routerName";
import { mobilePage } from "../pages/Mobile";
import { desktopPage } from "../pages/Private";
import { publicPage } from "../pages/Public";
import { BlankPage } from "../pages/Public/error/BlankPage";
import ErrorNetworkPage from "../pages/Public/error/ErrorNetwork/ErrorNetworkPage";
import NotFoundPage from "../pages/Public/error/NotFound/NotFoundPage";

// Public Routes
const publicRoutes = [
  { path: publicRoutesName.register, component: publicPage.RegisterPage },
  { path: publicRoutesName.login, component: publicPage.LoginPage },
  {
    path: publicRoutesName.forgotPassword,
    component: publicPage.ForgotPasswordPage,
  },
  {
    path: publicRoutesName.confirmOtp,
    component: publicPage.ConfirmOtpPage,
  },
  {
    path: publicRoutesName.confirmPassword,
    component: publicPage.ConfirmPasswordPage,
  },
  { path: publicRoutesName.error404, component: NotFoundPage },
  { path: publicRoutesName.errorNetwork, component: ErrorNetworkPage },
  { path: publicRoutesName.blank, component: BlankPage },

  // invite
  {
    path: publicRoutesName.confirmInviteSuccess,
    component: publicPage.ConfirmInviteSuccessPage,
  },
  {
    path: publicRoutesName.confirmInviteFailed,
    component: publicPage.ConfirmInviteFailedPage,
  },
  {
    path: publicRoutesName.auth,
    component: publicPage.AuthPage,
  },
];

// Private Routes
const privateRoutes: {
  path: string;
  component: React.FC;
  mobileComponent?: React.FC;
}[] = [
  {
    path: privateRoutesName.dashboard,
    component: desktopPage.HomePage,
    mobileComponent: mobilePage.personal,
  },
  {
    path: privateRoutesName.setting,
    component: desktopPage.SettingPage,
  },
  {
    path: privateRoutesName.profile,
    component: desktopPage.ProfilePage,
  },
  {
    path: privateRoutesName.dietaryProfile,
    component: desktopPage.DietaryProfilePage,
  },

  {
    path: privateRoutesName.inventories.ingredient,
    component: desktopPage.IngredientPage,
  },
  {
    path: privateRoutesName.inventories.shoppingList,
    component: desktopPage.ShoppingListPage,
  },
  {
    path: privateRoutesName.inventories.fridgeItem,
    component: desktopPage.FridgeItemPage,
  },
  {
    path: privateRoutesName.inventories.inventoryTransaction,
    component: desktopPage.InventoryTransactionPage,
  },
  {
    path: privateRoutesName.inventories.recipe,
    component: desktopPage.RecipePage,
  },
  {
    path: privateRoutesName.inventories.mealPlan,
    component: desktopPage.MealPlanPage,
  },
  {
    path: privateRoutesName.inventories.report,
    component: desktopPage.ReportPage,
  },

  {
    path: privateRoutesName.products.item,
    component: desktopPage.ItemPage,
  },
  {
    path: privateRoutesName.products.modifierGroup,
    component: desktopPage.ModifierGroupPage,
  },

  {
    path: privateRoutesName.categories.store,
    component: desktopPage.StorePage,
  },

  {
    path: privateRoutesName.categories.user,
    component: desktopPage.UserPage,
  },
  {
    path: privateRoutesName.household,
    component: desktopPage.HouseholdPage,
    mobileComponent: mobilePage.household,
  },
  {
    path: privateRoutesName.householdMembers,
    component: desktopPage.HouseholdMembersPage,
  },
  {
    path: privateRoutesName.categories.permission,
    component: desktopPage.RolePage,
  },
];

export { publicRoutes, privateRoutes };
