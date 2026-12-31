import { injectable, inject } from "inversify";
import { NextFunction, Request, Response } from "express";
import { FridgeItemService } from "./fridgeItem.service";
import { BaseController } from "@/shared/base/BaseController";
import { FRIDGE_ITEM_TYPES } from "./fridgeItem.types";
import { FridgeItem } from "@/database/models/FridgeItem";
import { File } from "@/database/models/File";
import { FileCategoryEnum } from "@/shared/constants/enum";
import DatabaseConfig from "@/config/database";
import {
  getShoppingHouseholdId,
  getShoppingUserId,
} from "@/module/shoppingList/shoppingList.access";
import { NotFoundError } from "@/shared/types/errors";
import { asyncHandler, sendResponse } from "@/shared/utils/controller.utils";
import {
  FridgeItemQuerySchema,
  MoveFridgeItemLocationSchema,
  ConsumeFridgeItemSchema,
  WasteFridgeItemSchema,
} from "./fridgeItem.validator";

@injectable()
export class FridgeItemController extends BaseController<FridgeItem> {
  protected service: FridgeItemService;
  constructor(
    @inject(FRIDGE_ITEM_TYPES.FridgeItemService) service: FridgeItemService,
  ) {
    super();
    this.service = service;
  }

  listForHousehold = asyncHandler(async (req: Request, res: Response) => {
    const householdId = await getShoppingHouseholdId(
      DatabaseConfig.manager,
      getShoppingUserId(req),
    );
    const { page, size, location, keyword } = FridgeItemQuerySchema.parse(req.query);
    const query = DatabaseConfig.manager
      .createQueryBuilder(FridgeItem, "fridge")
      .innerJoin("fridge.shoppingListItem", "item")
      .innerJoin(
        "item.shoppingList",
        "list",
        "list.householdId = :householdId",
        { householdId },
      )
      .leftJoinAndSelect("fridge.ingredient", "ingredient")
      .leftJoinAndSelect("fridge.unit", "unit")
      .andWhere("fridge.quantity > :minQuantity", { minQuantity: 0 });
    if (location) query.andWhere("fridge.location = :location", { location });
    if (keyword) {
      query.andWhere("ingredient.name ILIKE :keyword", {
        keyword: `%${keyword.replace(/[\\%_]/g, "\\$&")}%`,
      });
    }
    const [data, totalRecords] = await query
      .orderBy("fridge.createdAt", "DESC")
      .addOrderBy("fridge.id", "DESC")
      .skip((page - 1) * size)
      .take(size)
      .getManyAndCount();
    res.status(200).json({
      success: true,
      statusCode: 200,
      message: "Success",
      data,
      pagination: {
        totalRecords,
        currentPage: page,
        size,
        totalPages: Math.ceil(totalRecords / size),
      },
    });
  });

  getForHousehold = asyncHandler(async (req: Request, res: Response) => {
    const householdId = await getShoppingHouseholdId(
      DatabaseConfig.manager,
      getShoppingUserId(req),
    );
    const item = await DatabaseConfig.manager
      .createQueryBuilder(FridgeItem, "fridge")
      .innerJoin("fridge.shoppingListItem", "item")
      .innerJoin(
        "item.shoppingList",
        "list",
        "list.householdId = :householdId",
        { householdId },
      )
      .leftJoinAndSelect("fridge.ingredient", "ingredient")
      .leftJoinAndSelect("fridge.unit", "unit")
      .where("fridge.id = :id", { id: req.params.id })
      .getOne();
    if (!item) throw new NotFoundError("Không tìm thấy thực phẩm trong kho");
    sendResponse({ res, data: item });
  });

  updateLocation = asyncHandler(async (req: Request, res: Response) => {
    const userId = getShoppingUserId(req);
    const { location } = MoveFridgeItemLocationSchema.parse(req.body);
    const updated = await this.service.moveLocation(
      req.params.id,
      userId,
      location,
    );

    const item = await DatabaseConfig.manager
      .createQueryBuilder(FridgeItem, "fridge")
      .leftJoinAndSelect("fridge.ingredient", "ingredient")
      .leftJoinAndSelect("fridge.unit", "unit")
      .where("fridge.id = :id", { id: updated.id })
      .andWhere("fridge.householdId = :householdId", {
        householdId: updated.householdId,
      })
      .getOne();

    sendResponse({
      res,
      data: item ?? updated,
      message: "Chuyển vị trí thành công",
    });
  });

  consume = asyncHandler(async (req: Request, res: Response) => {
    const userId = getShoppingUserId(req);
    const { quantity } = ConsumeFridgeItemSchema.parse(req.body);
    const consumed = await this.service.consume(
      req.params.id,
      userId,
      quantity,
    );

    const item = await DatabaseConfig.manager
      .createQueryBuilder(FridgeItem, "fridge")
      .leftJoinAndSelect("fridge.ingredient", "ingredient")
      .leftJoinAndSelect("fridge.unit", "unit")
      .where("fridge.id = :id", { id: consumed.id })
      .andWhere("fridge.householdId = :householdId", {
        householdId: consumed.householdId,
      })
      .getOne();

    sendResponse({
      res,
      data: item ?? consumed,
      message: "Tiêu thụ thực phẩm thành công",
    });
  });

  recordWaste = asyncHandler(async (req: Request, res: Response) => {
    const result = await this.service.recordWaste(
      req.params.id,
      getShoppingUserId(req),
      WasteFridgeItemSchema.parse(req.body),
    );
    sendResponse({
      res,
      data: {
        item: result.item,
        transaction: {
          id: result.transaction.id,
          transactionType: result.transaction.transactionType,
          wasteReason: result.transaction.wasteReason,
          quantityBefore: result.transaction.quantityBefore,
          quantityDelta: result.transaction.quantityDelta,
          quantityAfter: result.transaction.quantityAfter,
          unitCost: result.transaction.unitCost,
          valueDelta: result.transaction.valueDelta,
          unitId: result.transaction.unitId,
          note: result.transaction.note,
          createdAt: result.transaction.createdAt,
        },
      },
      message: "Ghi nhận lãng phí thành công",
    });
  });
}
