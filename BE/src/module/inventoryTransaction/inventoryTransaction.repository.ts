import {
  BaseRepository,
  IFindPaginationOptions,
} from "@/shared/base/BaseRepository";
import { InventoryTransaction } from "@/database/models/InventoryTransaction";
import { InventoryTransactionSelectFull, InventoryTransactionRelations } from "./inventoryTransaction.select";
import { SelectQueryBuilder } from "typeorm";

export class InventoryTransactionRepository extends BaseRepository<InventoryTransaction> {
  protected entityClass = InventoryTransaction;
  protected selectedFields = InventoryTransactionSelectFull;
  protected relations = InventoryTransactionRelations;


}
