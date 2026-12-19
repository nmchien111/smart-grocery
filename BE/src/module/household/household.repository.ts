import {
  BaseRepository,
  IFindPaginationOptions,
} from "@/shared/base/BaseRepository";
import { Household } from "@/database/models/Household";
import { HouseholdSelectFull, HouseholdRelations } from "./household.select";
import { SelectQueryBuilder } from "typeorm";

export class HouseholdRepository extends BaseRepository<Household> {
  protected entityClass = Household;
  protected selectedFields = HouseholdSelectFull;
  protected relations = HouseholdRelations;
}
