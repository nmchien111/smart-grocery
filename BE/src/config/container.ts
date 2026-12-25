import { attributeModule } from "@/module/attribute";
import { authModule } from "@/module/auth";
import { fileModule } from "@/module/file";
import { notificationModule } from "@/module/notification";
import { householdModule } from "@/module/household";
import { permissionModule } from "@/module/permission";
import { userModule } from "@/module/user";
import { Container } from "inversify";
import { ingredientModule } from "@/module/ingredient";
import { shoppingListModule } from "@/module/shoppingList";
import { unitModule } from "@/module/unit";
import { recipeModule } from "@/module/recipe";
import { mealPlanModule } from "@/module/mealPlan";
import { aiModule } from "@/module/ai";
import { inventoryTransactionModule } from "@/module/inventoryTransaction";
import { dietaryProfileModule } from "@/module/dietaryProfile";
import { fridgeItemModule } from "@/module/fridgeItem";
import { reportModule } from "@/module/report";

//# ================== Container Setup ====================
const container = new Container();

container.load(
  authModule,
  userModule,
  attributeModule,
  fileModule,
  permissionModule,
  notificationModule,
  householdModule,
  ingredientModule,
  shoppingListModule,
  unitModule,
  recipeModule,
  mealPlanModule,
  aiModule,
  inventoryTransactionModule,
  dietaryProfileModule,
  fridgeItemModule,
  reportModule
);

export { container };
