import { ContainerModule } from "inversify";
import { InventoryTransactionController } from "./inventoryTransaction.controller";
import { InventoryTransactionService } from "./inventoryTransaction.service";
import { InventoryTransactionRepository } from "./inventoryTransaction.repository";
import { INVENTORY_TRANSACTION_TYPES } from "./inventoryTransaction.types";
import { InventoryTransactionRouter } from "./inventoryTransaction.route";

const inventoryTransactionModule = new ContainerModule((bind) => {
  bind<InventoryTransactionController>(INVENTORY_TRANSACTION_TYPES.InventoryTransactionController).to(InventoryTransactionController);
  bind<InventoryTransactionService>(INVENTORY_TRANSACTION_TYPES.InventoryTransactionService).to(InventoryTransactionService);
  bind<InventoryTransactionRepository>(INVENTORY_TRANSACTION_TYPES.InventoryTransactionRepository).to(InventoryTransactionRepository);
  bind<InventoryTransactionRouter>(INVENTORY_TRANSACTION_TYPES.InventoryTransactionRouter).to(InventoryTransactionRouter);
});

export { inventoryTransactionModule };
