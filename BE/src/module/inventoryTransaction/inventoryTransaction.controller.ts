import { injectable, inject } from "inversify";
import { Request, Response } from "express";
import { InventoryTransaction } from "@/database/models/InventoryTransaction";
import { getShoppingUserId } from "@/module/shoppingList/shoppingList.access";
import { BaseController } from "@/shared/base/BaseController";
import { asyncHandler, sendResponse } from "@/shared/utils/controller.utils";
import { InventoryTransactionService } from "./inventoryTransaction.service";
import { INVENTORY_TRANSACTION_TYPES } from "./inventoryTransaction.types";
import { InventoryTransactionQuerySchema } from "./inventoryTransaction.validator";

@injectable()
export class InventoryTransactionController extends BaseController<InventoryTransaction> {
  protected service: InventoryTransactionService;

  constructor(
    @inject(INVENTORY_TRANSACTION_TYPES.InventoryTransactionService)
    service: InventoryTransactionService,
  ) {
    super();
    this.service = service;
  }

  listForHousehold = asyncHandler(async (req: Request, res: Response) => {
    const query = InventoryTransactionQuerySchema.parse(req.query);
    const { page, size } = query;
    const { data, totalRecords } = await this.service.listForUser(getShoppingUserId(req), query);
    res.status(200).json({
      success: true,
      statusCode: 200,
      message: "Success",
      data,
      pagination: { currentPage: page, size, totalRecords, totalPages: Math.ceil(totalRecords / size) },
    });
  });

  getForHousehold = asyncHandler(async (req: Request, res: Response) => {
    const transaction = await this.service.getForUser(getShoppingUserId(req), req.params.id);
    sendResponse({ res, data: transaction });
  });
}
