import { injectable, inject } from "inversify";
import { Request } from "express";
import { BaseService } from "@/shared/base/BaseService";
import { RecipeRepository } from "./recipe.repository";
import { Recipe } from "@/database/models/Recipe";
import { DeepPartial, EntityManager } from "typeorm";
import { AuthUtils } from "@/shared/utils/auth.utils";
import { RECIPE_TYPES } from "./recipe.types";
import { BadRequestError, ForbiddenError } from "@/shared/types/errors";
import { ErrorsMessages } from "@/shared/constants/errors";
import { isSystemAdmin } from "@/shared/middleware/permission.middleware";

@injectable()
export class RecipeService extends BaseService<Recipe> {
  protected repository: RecipeRepository;
  protected uniqueFields: (keyof Recipe)[] = [

  ];
  protected searchableFields = ["name", "code", "phone", "email"];

  constructor(
    @inject(RECIPE_TYPES.RecipeRepository)
    repository: RecipeRepository,
  ) {
    super();
    this.repository = repository;
  }


}
