import { Entity } from "@/shared/base/entity";
import { ApiRequestQuery } from "@/shared/interfaces/api";
import { Attribute } from "../attribute";
import { ItemVariant } from "../itemVariant";
import { ItemModifierGroup } from "../itemModifierGroup";

export interface ItemQuery extends ApiRequestQuery {
  moreQuery?: any;
}

export interface Item extends Entity {
  name: string;

  categoryId: string | null;
  category: Attribute | null;

  unitId: string | null;
  unit: Attribute | null;

  isActive: boolean;

  variants: ItemVariant[];

  itemModifierGroups?: ItemModifierGroup[];
}
