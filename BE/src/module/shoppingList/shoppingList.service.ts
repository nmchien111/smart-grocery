import { injectable, inject } from "inversify";
import { Request } from "express";
import { BaseService } from "@/shared/base/BaseService";
import { ShoppingListRepository } from "./shoppingList.repository";
import { ShoppingList } from "@/database/models/ShoppingList";
import { DeepPartial, EntityManager } from "typeorm";
import { AuthUtils } from "@/shared/utils/auth.utils";
import { SHOPPING_LIST_TYPES } from "./shoppingList.types";
import { BadRequestError, ForbiddenError } from "@/shared/types/errors";
import { ErrorsMessages } from "@/shared/constants/errors";
import { isSystemAdmin } from "@/shared/middleware/permission.middleware";

@injectable()
export class ShoppingListService extends BaseService<ShoppingList> {
  protected repository: ShoppingListRepository;
  protected uniqueFields: (keyof ShoppingList)[] = [

  ];
  protected searchableFields = ["name", "code", "phone", "email"];

  constructor(
    @inject(SHOPPING_LIST_TYPES.ShoppingListRepository)
    repository: ShoppingListRepository,
  ) {
    super();
    this.repository = repository;
  }


}
