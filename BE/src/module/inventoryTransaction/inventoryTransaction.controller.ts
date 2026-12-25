import { injectable, inject } from "inversify";
import { NextFunction, Request, Response } from "express";
import { InventoryTransactionService } from "./inventoryTransaction.service";
import { BaseController } from "@/shared/base/BaseController";
import { INVENTORY_TRANSACTION_TYPES } from "./inventoryTransaction.types";
import { InventoryTransaction } from "@/database/models/InventoryTransaction";
import { File } from "@/database/models/File";
import { FileCategoryEnum } from "@/shared/constants/enum";



@injectable()
export class InventoryTransactionController extends BaseController<InventoryTransaction> {
  protected service: InventoryTransactionService;
  constructor(@inject(INVENTORY_TRANSACTION_TYPES.InventoryTransactionService) service: InventoryTransactionService) {
    super();
    this.service = service;
  }


}
