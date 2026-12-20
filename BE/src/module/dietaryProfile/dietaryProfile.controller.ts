import { injectable, inject } from "inversify";
import { NextFunction, Request, Response } from "express";
import { DietaryProfileService } from "./dietaryProfile.service";
import { BaseController } from "@/shared/base/BaseController";
import { DIETARY_PROFILE_TYPES } from "./dietaryProfile.types";
import { UserDietaryProfile } from "@/database/models/UserDietaryProfile";
import { File } from "@/database/models/File";
import { FileCategoryEnum } from "@/shared/constants/enum";



@injectable()
export class DietaryProfileController extends BaseController<UserDietaryProfile> {
  protected service: DietaryProfileService;
  constructor(@inject(DIETARY_PROFILE_TYPES.DietaryProfileService) service: DietaryProfileService) {
    super();
    this.service = service;
  }


}
