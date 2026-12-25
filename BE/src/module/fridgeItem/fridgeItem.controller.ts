import { injectable, inject } from "inversify";
import { NextFunction, Request, Response } from "express";
import { FridgeItemService } from "./fridgeItem.service";
import { BaseController } from "@/shared/base/BaseController";
import { FRIDGE_ITEM_TYPES } from "./fridgeItem.types";
import { FridgeItem } from "@/database/models/FridgeItem";
import { File } from "@/database/models/File";
import { FileCategoryEnum } from "@/shared/constants/enum";



@injectable()
export class FridgeItemController extends BaseController<FridgeItem> {
  protected service: FridgeItemService;
  constructor(@inject(FRIDGE_ITEM_TYPES.FridgeItemService) service: FridgeItemService) {
    super();
    this.service = service;
  }


}
