import { Entity } from "@/shared/base/entity";
import { ApiRequestQuery } from "@/shared/interfaces/api";
import { Attribute } from "../attribute";

export interface ShoppingListQuery extends ApiRequestQuery {
  moreQuery?: any;
}

export interface ExtraUnit extends Entity {
  shoppingListId: string;
  shoppingList: ShoppingList | null;

  unitId: string;
  unit: Attribute | null;

  conversionRate: number;

  defaultCostPerUnit: number;
}

export interface ShoppingList extends Entity {
  name: string;

  categoryId: string | null;

  defaultUnitId: string;

  defaultShelfLifeDays: number | null;
  storageTip: string | null;

  isVerified: boolean;

  category?: Attribute | null;

  // defaultUnit?: Unit;
}
