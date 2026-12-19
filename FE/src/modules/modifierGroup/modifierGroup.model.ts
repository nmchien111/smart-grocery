import { Entity } from "@/shared/base/entity";
import { ApiRequestQuery } from "@/shared/interfaces/api";
import { ModifierOption } from "../modifierOption/modifierOption.model";
import { ItemModifierGroup } from "../itemModifierGroup";

export interface ModifierGroupQuery extends ApiRequestQuery {
  moreQuery?: any;
}

export interface ModifierGroup extends Entity {
  name: string;
  allowMultiple: boolean;
  options: ModifierOption[];
  itemModifierGroups: ItemModifierGroup[];
}
