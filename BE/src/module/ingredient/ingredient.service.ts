import { injectable, inject } from "inversify";
import { Request } from "express";
import { BaseService } from "@/shared/base/BaseService";
import { IngredientRepository } from "./ingredient.repository";
import { Ingredient } from "@/database/models/Ingredient";
import { DeepPartial, EntityManager } from "typeorm";
import { AuthUtils } from "@/shared/utils/auth.utils";
import { INGREDIENT_TYPES } from "./ingredient.types";
import { BadRequestError, ForbiddenError } from "@/shared/types/errors";
import { ErrorsMessages } from "@/shared/constants/errors";
import { isSystemAdmin } from "@/shared/middleware/permission.middleware";

@injectable()
export class IngredientService extends BaseService<Ingredient> {
  protected repository: IngredientRepository;
  protected uniqueFields: (keyof Ingredient)[] = [

  ];
  protected searchableFields = ["name", "code", "phone", "email"];

  constructor(
    @inject(INGREDIENT_TYPES.IngredientRepository)
    repository: IngredientRepository,
  ) {
    super();
    this.repository = repository;
  }


}
