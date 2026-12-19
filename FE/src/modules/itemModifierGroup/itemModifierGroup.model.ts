import { Entity } from "@/shared/base/entity";
import { ApiRequestQuery } from "@/shared/interfaces/api";
import { Item } from "../item/item.model";
import { ModifierGroup } from "../modifierGroup";

export interface ItemModifierGroupQuery extends ApiRequestQuery {
  moreQuery?: any;
}

export interface ItemModifierGroup extends Entity {
  itemId: string;
  item: Item;

  modifierGroupId: string;
  modifierGroup: ModifierGroup;

  minSelection: number; // Số lượng option tối thiểu
  maxSelection: number | null; // Số lượng option tối đa có thể chọn
}
