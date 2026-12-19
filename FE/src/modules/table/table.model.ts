import { ApiRequestQuery } from "@/shared/interfaces/api";
import { Area } from "../area";
import { TableShapeEnum, TableTypeEnum } from "@/shared/constants/enum";
import { BaseEntityWithStore } from "../store";

export interface TableQuery extends ApiRequestQuery {
  moreQuery?: any;
}

export interface Table extends BaseEntityWithStore {
  name: string;

  type: TableTypeEnum;

  shape: TableShapeEnum;

  x: number;

  y: number;

  rotation: number;

  areaId: string;
  area: Area;
}
