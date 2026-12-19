import { Entity } from "@/shared/base/entity";
import { ApiRequestQuery } from "@/shared/interfaces/api";
import { Address } from "@/shared/interfaces/common";
import { File } from "@/shared/interfaces/file";

export interface StoreQuery extends ApiRequestQuery {
  moreQuery?: any;
}

export interface Store extends Entity {
  code: string;
  name: string;

  image?: File[] | null;

  email: string | null;
  phone: string | null;

  taxCode: string | null;
  address: Address | null;

  kpiTargets: number | null;

  isActive: boolean;

  employeeCount: number;
  areaCount: number;
  tableCount: number;
}

export interface BaseEntityWithStore extends Entity {
  storeId: string;
  store: Store;
}
