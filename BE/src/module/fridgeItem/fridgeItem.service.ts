import { injectable, inject } from "inversify";
import { Request } from "express";
import { BaseService } from "@/shared/base/BaseService";
import { FridgeItemRepository } from "./fridgeItem.repository";
import { FridgeItem } from "@/database/models/FridgeItem";
import { DeepPartial, EntityManager } from "typeorm";
import { AuthUtils } from "@/shared/utils/auth.utils";
import { FRIDGE_ITEM_TYPES } from "./fridgeItem.types";
import { BadRequestError, ForbiddenError } from "@/shared/types/errors";
import { ErrorsMessages } from "@/shared/constants/errors";
import { isSystemAdmin } from "@/shared/middleware/permission.middleware";

@injectable()
export class FridgeItemService extends BaseService<FridgeItem> {
  protected repository: FridgeItemRepository;
  protected uniqueFields: (keyof FridgeItem)[] = [

  ];
  protected searchableFields = ["name", "code", "phone", "email"];

  constructor(
    @inject(FRIDGE_ITEM_TYPES.FridgeItemRepository)
    repository: FridgeItemRepository,
  ) {
    super();
    this.repository = repository;
  }


}
