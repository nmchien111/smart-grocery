import { injectable, inject } from "inversify";
import { NextFunction, Request, Response } from "express";
import { ShoppingListService } from "./shoppingList.service";
import { BaseController } from "@/shared/base/BaseController";
import { SHOPPING_LIST_TYPES } from "./shoppingList.types";
import { ShoppingList } from "@/database/models/ShoppingList";
import { File } from "@/database/models/File";
import { FileCategoryEnum } from "@/shared/constants/enum";



@injectable()
export class ShoppingListController extends BaseController<ShoppingList> {
  protected service: ShoppingListService;
  constructor(@inject(SHOPPING_LIST_TYPES.ShoppingListService) service: ShoppingListService) {
    super();
    this.service = service;
  }


}
