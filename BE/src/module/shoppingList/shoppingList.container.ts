import { ContainerModule } from "inversify";
import { ShoppingListController } from "./shoppingList.controller";
import { ShoppingListService } from "./shoppingList.service";
import { ShoppingListRepository } from "./shoppingList.repository";
import { SHOPPING_LIST_TYPES } from "./shoppingList.types";
import { ShoppingListRouter } from "./shoppingList.route";
import { ShoppingListItemService } from "./shoppingListItem.service";

const shoppingListModule = new ContainerModule((bind) => {
  bind<ShoppingListController>(SHOPPING_LIST_TYPES.ShoppingListController).to(ShoppingListController);
  bind<ShoppingListService>(SHOPPING_LIST_TYPES.ShoppingListService).to(ShoppingListService);
  bind<ShoppingListItemService>(SHOPPING_LIST_TYPES.ShoppingListItemService).to(ShoppingListItemService);
  bind<ShoppingListRepository>(SHOPPING_LIST_TYPES.ShoppingListRepository).to(ShoppingListRepository);
  bind<ShoppingListRouter>(SHOPPING_LIST_TYPES.ShoppingListRouter).to(ShoppingListRouter);
});

export { shoppingListModule };
