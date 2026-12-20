import { injectable, inject } from "inversify";
import { Request } from "express";
import { BaseService } from "@/shared/base/BaseService";
import { DietaryProfileRepository } from "./dietaryProfile.repository";
import { UserDietaryProfile } from "@/database/models/UserDietaryProfile";
import { DeepPartial, EntityManager } from "typeorm";
import { AuthUtils } from "@/shared/utils/auth.utils";
import { DIETARY_PROFILE_TYPES } from "./dietaryProfile.types";
import { BadRequestError, ForbiddenError } from "@/shared/types/errors";
import { ErrorsMessages } from "@/shared/constants/errors";
import { isSystemAdmin } from "@/shared/middleware/permission.middleware";

@injectable()
export class DietaryProfileService extends BaseService<UserDietaryProfile> {
  protected repository: DietaryProfileRepository;
  protected uniqueFields: (keyof UserDietaryProfile)[] = [

  ];
  protected searchableFields = ["name", "code", "phone", "email"];

  constructor(
    @inject(DIETARY_PROFILE_TYPES.DietaryProfileRepository)
    repository: DietaryProfileRepository,
  ) {
    super();
    this.repository = repository;
  }


}
