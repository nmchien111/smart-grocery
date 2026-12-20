import { Unit } from "@/database/models/Unit";
import { BaseSelect } from "@/shared/base/BaseSelect";
import { FindOptionsRelations, FindOptionsSelect } from "typeorm";

export const UnitSelectBasic: FindOptionsSelect<Unit> = {
  ...BaseSelect,

};

export const UnitSelectFull: FindOptionsSelect<Unit> = {
  ...UnitSelectBasic,

};

export const UnitRelations: FindOptionsRelations<Unit> = {

};
