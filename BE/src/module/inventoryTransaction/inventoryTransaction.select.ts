import { InventoryTransaction } from "@/database/models/InventoryTransaction";
import { BaseSelect } from "@/shared/base/BaseSelect";
import { FindOptionsRelations, FindOptionsSelect } from "typeorm";

export const InventoryTransactionSelectBasic: FindOptionsSelect<InventoryTransaction> = {
  ...BaseSelect,


};

export const InventoryTransactionSelectFull: FindOptionsSelect<InventoryTransaction> = {
  ...InventoryTransactionSelectBasic,

};

export const InventoryTransactionRelations: FindOptionsRelations<InventoryTransaction> = {

};
