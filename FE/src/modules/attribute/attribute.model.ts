import { Entity } from "@/shared/base/entity";
import { AttributeTypeEnum } from "@/shared/constants/enum";
import { ApiRequestQuery } from "@/shared/interfaces/api";

export interface AttributeSnapshot {
  id: string;
  name: string;
}

export interface AttributeQuery extends ApiRequestQuery {
  moreQuery?: any;
  type?: AttributeTypeEnum;
}

export interface Attribute extends Entity {
  name: string;
  type: AttributeTypeEnum;
}
