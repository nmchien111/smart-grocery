import {
  BaseRepository,
  IFindPaginationOptions,
} from "@/shared/base/BaseRepository";
import { Unit } from "@/database/models/Unit";
import { UnitSelectFull, UnitRelations } from "./unit.select";
import { SelectQueryBuilder } from "typeorm";

export class UnitRepository extends BaseRepository<Unit> {
  protected entityClass = Unit;
  protected selectedFields = UnitSelectFull;
  protected relations = UnitRelations;


}
