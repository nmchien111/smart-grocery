import { injectable, inject } from "inversify";
import { Request } from "express";
import { BaseService } from "@/shared/base/BaseService";
import { HouseholdRepository } from "./household.repository";
import { Household } from "@/database/models/Household";
import { DeepPartial, EntityManager } from "typeorm";
import { AuthUtils } from "@/shared/utils/auth.utils";
import { HOUSEHOLD_TYPES } from "./household.types";
import { BadRequestError } from "@/shared/types/errors";
import { ErrorsMessages } from "@/shared/constants/errors";

@injectable()
export class HouseholdService extends BaseService<Household> {
  protected repository: HouseholdRepository;
  protected uniqueFields: (keyof Household)[] = [];
  protected searchableFields = ["name", "code", "phone", "email"];

  constructor(
    @inject(HOUSEHOLD_TYPES.HouseholdRepository)
    repository: HouseholdRepository,
  ) {
    super();
    this.repository = repository;
  }
}
