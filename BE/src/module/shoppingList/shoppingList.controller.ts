import { ShoppingList } from "@/database/models/ShoppingList";
import { BaseController } from "@/shared/base/BaseController";
import { asyncHandler, sendResponse } from "@/shared/utils/controller.utils";
import { Request, Response } from "express";
import { inject, injectable } from "inversify";
import { getShoppingUserId } from "./shoppingList.access";
import { ShoppingListService } from "./shoppingList.service";
import { ShoppingListItemService } from "./shoppingListItem.service";
import { SHOPPING_LIST_TYPES } from "./shoppingList.types";
import { ShoppingListItemQuerySchema, ShoppingListQuerySchema } from "./shoppingList.validator";

@injectable()
export class ShoppingListController extends BaseController<ShoppingList> {
  constructor(
    @inject(SHOPPING_LIST_TYPES.ShoppingListService)
    protected service: ShoppingListService,
    @inject(SHOPPING_LIST_TYPES.ShoppingListItemService)
    private itemService: ShoppingListItemService,
  ) {
    super();
  }

  listShoppingLists = asyncHandler(async (req: Request, res: Response) => {
    const result = await this.service.listForUser(getShoppingUserId(req), ShoppingListQuerySchema.parse(req.query));
    res.status(200).json({ success: true, statusCode: 200, message: "Success", ...result });
  });

  getShoppingList = asyncHandler(async (req: Request, res: Response) => {
    const data = await this.service.getForUser(req.params.id, getShoppingUserId(req));
    sendResponse({ res, data });
  });

  createShoppingList = asyncHandler(async (req: Request, res: Response) => {
    const data = await this.service.createForUser(getShoppingUserId(req), req.body);
    sendResponse({ res, data, statusCode: 201 });
  });

  updateShoppingList = asyncHandler(async (req: Request, res: Response) => {
    const data = await this.service.updateForUser(req.params.id, getShoppingUserId(req), req.body);
    sendResponse({ res, data });
  });

  deleteShoppingList = asyncHandler(async (req: Request, res: Response) => {
    await this.service.deleteForUser(req.params.id, getShoppingUserId(req));
    sendResponse({ res });
  });

  completeShoppingList = asyncHandler(async (req: Request, res: Response) => {
    const data = await this.service.completeForUser(req.params.id, getShoppingUserId(req), req.body);
    sendResponse({ res, data });
  });

  listItems = asyncHandler(async (req: Request, res: Response) => {
    const result = await this.itemService.list(
      req.params.id, getShoppingUserId(req), ShoppingListItemQuerySchema.parse(req.query),
    );
    res.status(200).json({ success: true, statusCode: 200, message: "Success", ...result });
  });

  getItem = asyncHandler(async (req: Request, res: Response) => {
    const data = await this.itemService.get(req.params.id, req.params.itemId, getShoppingUserId(req));
    sendResponse({ res, data });
  });

  createItem = asyncHandler(async (req: Request, res: Response) => {
    const data = await this.itemService.create(req.params.id, getShoppingUserId(req), req.body);
    sendResponse({ res, data, statusCode: 201 });
  });

  updateItem = asyncHandler(async (req: Request, res: Response) => {
    const data = await this.itemService.update(req.params.id, req.params.itemId, getShoppingUserId(req), req.body);
    sendResponse({ res, data });
  });

  deleteItem = asyncHandler(async (req: Request, res: Response) => {
    await this.itemService.delete(req.params.id, req.params.itemId, getShoppingUserId(req));
    sendResponse({ res });
  });
}
