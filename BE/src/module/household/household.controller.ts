import { injectable, inject } from "inversify";
import { HouseholdService } from "./household.service";
import { BaseController } from "@/shared/base/BaseController";
import { HOUSEHOLD_TYPES } from "./household.types";
import { Household } from "@/database/models/Household";

@injectable()
export class HouseholdController extends BaseController<Household> {
  protected service: HouseholdService;
  constructor(
    @inject(HOUSEHOLD_TYPES.HouseholdService) service: HouseholdService,
  ) {
    super();
    this.service = service;
  }

}
