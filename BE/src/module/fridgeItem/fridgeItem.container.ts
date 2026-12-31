import { ContainerModule } from "inversify";
import { FridgeItemController } from "./fridgeItem.controller";
import { FridgeItemService } from "./fridgeItem.service";
import { FridgeItemRepository } from "./fridgeItem.repository";
import { FRIDGE_ITEM_TYPES } from "./fridgeItem.types";
import { FridgeItemRouter } from "./fridgeItem.route";

const fridgeItemModule = new ContainerModule((bind) => {
  bind<FridgeItemController>(FRIDGE_ITEM_TYPES.FridgeItemController).to(FridgeItemController);
  bind<FridgeItemService>(FRIDGE_ITEM_TYPES.FridgeItemService).to(FridgeItemService);
  bind<FridgeItemRepository>(FRIDGE_ITEM_TYPES.FridgeItemRepository).to(FridgeItemRepository);
  bind<FridgeItemRouter>(FRIDGE_ITEM_TYPES.FridgeItemRouter).to(FridgeItemRouter);
});

export { fridgeItemModule };
