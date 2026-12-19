import { ApiRequestQuery } from "@/shared/interfaces/api";
import { Table } from "../table";
import { BaseEntityWithStore } from "../store";

export interface AreaQuery extends ApiRequestQuery {
  moreQuery?: any;
}

export interface Area extends BaseEntityWithStore {
  name: string;

  tables: Table[];

  tableCount: number;
  activeTableCount: number;
  occupiedTableCount: number;
}
