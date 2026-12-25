import { container } from "@/config/container";
import { ATTRIBUTE_TYPES, AttributeRouter } from "@/module/attribute";
import { AuthRouter, AUTH_TYPES } from "@/module/auth";
import { FILE_TYPES, FileRouter } from "@/module/file";
import { PERMISSION_TYPES, PermissionRouter } from "@/module/permission";
import { USER_TYPES, UserRouter } from "@/module/user";
import { HOUSEHOLD_TYPES, HouseholdRouter } from "@/module/household";
import {
  authenticate,
  authorization,
} from "@/shared/middleware/auth.middleware";
import { getCode } from "@/shared/utils/code.utils";
import { Router } from "express";
import { INGREDIENT_TYPES, IngredientRouter } from "@/module/ingredient";
import { UNIT_TYPES, UnitRouter } from "@/module/unit";
import { RECIPE_TYPES, RecipeRouter } from "@/module/recipe";
import { MEAL_PLAN_TYPES, MealPlanRouter } from "@/module/mealPlan";
import { AI_TYPES, AiRouter } from "@/module/ai";
import { INVENTORY_TRANSACTION_TYPES, InventoryTransactionRouter } from "@/module/inventoryTransaction";
import { DIETARY_PROFILE_TYPES, DietaryProfileRouter } from "@/module/dietaryProfile";
import { FRIDGE_ITEM_TYPES, FridgeItemRouter } from "@/module/fridgeItem";
import { SHOPPING_LIST_TYPES, ShoppingListRouter } from "@/module/shoppingList";
import { REPORT_TYPES, ReportRouter } from "@/module/report";
import { ServiceUnavailableError } from "@/shared/types/errors";
const router = Router();
const authRouter = container.get<AuthRouter>(AUTH_TYPES.AuthRouter);
const userRouter = container.get<UserRouter>(USER_TYPES.UserRouter);
const householdRouter = container.get<HouseholdRouter>(
  HOUSEHOLD_TYPES.HouseholdRouter,
);
const attributeRouter = container.get<AttributeRouter>(
  ATTRIBUTE_TYPES.AttributeRouter,
);
const fileRouter = container.get<FileRouter>(FILE_TYPES.FileRouter);
const permissionRouter = container.get<PermissionRouter>(
  PERMISSION_TYPES.PermissionRouter,
);
const ingredientRouter = container.get<IngredientRouter>(INGREDIENT_TYPES.IngredientRouter);
const unitRouter = container.get<UnitRouter>(UNIT_TYPES.UnitRouter);
const recipeRouter = container.get<RecipeRouter>(RECIPE_TYPES.RecipeRouter);
const mealPlanRouter = container.get<MealPlanRouter>(MEAL_PLAN_TYPES.MealPlanRouter);
const aiRouter = container.get<AiRouter>(AI_TYPES.AiRouter);
const inventoryTransactionRouter = container.get<InventoryTransactionRouter>(INVENTORY_TRANSACTION_TYPES.InventoryTransactionRouter);
const dietaryProfileRouter = container.get<DietaryProfileRouter>(DIETARY_PROFILE_TYPES.DietaryProfileRouter);
const fridgeItemRouter = container.get<FridgeItemRouter>(FRIDGE_ITEM_TYPES.FridgeItemRouter);
const shoppingListRouter = container.get<ShoppingListRouter>(SHOPPING_LIST_TYPES.ShoppingListRouter);
const reportRouter = container.get<ReportRouter>(REPORT_TYPES.ReportRouter);

router.use("/auth", authRouter.getRouter());
router.use(authenticate); // Apply authentication middleware to all routes below
router.use(authorization); // Apply admin middleware to all routes below
router.use("/user", userRouter.getRouter());
router.use("/attribute", attributeRouter.getRouter());
router.use("/file", fileRouter.getRouter());
router.use("/role", permissionRouter.getRouter());

router.use("/household", householdRouter.getRouter());
router.use(
  [
    "/ingredient", "/unit", "/recipe", "/meal-plan", "/ai",
    "/inventory-transaction", "/dietary-profile", "/fridge-item",
    "/shopping-list", "/report",
  ],
  (_req, _res, next) => next(new ServiceUnavailableError("Chức năng đang được hoàn thiện")),
);
router.use("/ingredient", ingredientRouter.getRouter());
router.use("/unit", unitRouter.getRouter());
router.use("/recipe", recipeRouter.getRouter());
router.use("/meal-plan", mealPlanRouter.getRouter());
router.use("/ai", aiRouter.getRouter());
router.use("/inventory-transaction", inventoryTransactionRouter.getRouter());
router.use("/dietary-profile", dietaryProfileRouter.getRouter());
router.use("/fridge-item", fridgeItemRouter.getRouter());
router.use("/shopping-list", shoppingListRouter.getRouter());
router.use("/report", reportRouter.getRouter());
router.use("/code", getCode);

export default router;
