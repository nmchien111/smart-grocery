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

router.use("/auth", authRouter.getRouter());
router.use(authenticate); // Apply authentication middleware to all routes below
router.use(authorization); // Apply admin middleware to all routes below
router.use("/user", userRouter.getRouter());
router.use("/attribute", attributeRouter.getRouter());
router.use("/file", fileRouter.getRouter());
router.use("/role", permissionRouter.getRouter());

router.use("/household", householdRouter.getRouter());
router.use("/ingredient", ingredientRouter.getRouter());
router.use("/code", getCode);

export default router;
