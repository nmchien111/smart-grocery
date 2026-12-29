import { injectable, inject } from "inversify";
import DatabaseConfig from "@/config/database";
import { InventoryTransaction } from "@/database/models/InventoryTransaction";
import { getShoppingHouseholdId } from "@/module/shoppingList/shoppingList.access";
import { BaseService } from "@/shared/base/BaseService";
import { NotFoundError } from "@/shared/types/errors";
import { InventoryTransactionRepository } from "./inventoryTransaction.repository";
import { INVENTORY_TRANSACTION_TYPES } from "./inventoryTransaction.types";
import { InventoryTransactionQueryDto } from "./inventoryTransaction.validator";

@injectable()
export class InventoryTransactionService extends BaseService<InventoryTransaction> {
  protected repository: InventoryTransactionRepository;

  constructor(
    @inject(INVENTORY_TRANSACTION_TYPES.InventoryTransactionRepository)
    repository: InventoryTransactionRepository,
  ) {
    super();
    this.repository = repository;
  }

  async listForUser(userId: string, query: InventoryTransactionQueryDto) {
    const householdId = await getShoppingHouseholdId(DatabaseConfig.manager, userId);
    return this.repository.listForHousehold(householdId, query);
  }

  async getForUser(userId: string, id: string) {
    const householdId = await getShoppingHouseholdId(DatabaseConfig.manager, userId);
    const transaction = await this.repository.getForHousehold(householdId, id);
    if (!transaction) throw new NotFoundError("Không tìm thấy biến động kho");
    return transaction;
  }
}
