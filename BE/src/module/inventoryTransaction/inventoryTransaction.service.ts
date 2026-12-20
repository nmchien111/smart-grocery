import { injectable, inject } from "inversify";
import { Request } from "express";
import { BaseService } from "@/shared/base/BaseService";
import { InventoryTransactionRepository } from "./inventoryTransaction.repository";
import { InventoryTransaction } from "@/database/models/InventoryTransaction";
import { DeepPartial, EntityManager } from "typeorm";
import { AuthUtils } from "@/shared/utils/auth.utils";
import { INVENTORY_TRANSACTION_TYPES } from "./inventoryTransaction.types";
import { BadRequestError, ForbiddenError } from "@/shared/types/errors";
import { ErrorsMessages } from "@/shared/constants/errors";
import { isSystemAdmin } from "@/shared/middleware/permission.middleware";

@injectable()
export class InventoryTransactionService extends BaseService<InventoryTransaction> {
  protected repository: InventoryTransactionRepository;
  protected uniqueFields: (keyof InventoryTransaction)[] = [

  ];
  protected searchableFields = ["name", "code", "phone", "email"];

  constructor(
    @inject(INVENTORY_TRANSACTION_TYPES.InventoryTransactionRepository)
    repository: InventoryTransactionRepository,
  ) {
    super();
    this.repository = repository;
  }


}
