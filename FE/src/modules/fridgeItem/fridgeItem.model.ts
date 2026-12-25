import { Entity } from "@/shared/base/entity";
import { ApiRequestQuery } from "@/shared/interfaces/api";
import { Attribute } from "../attribute";

export interface FridgeItemQuery extends ApiRequestQuery {
  moreQuery?: any;
}

export interface ExtraUnit extends Entity {
  fridgeItemId: string;
  fridgeItem: FridgeItem | null;

  unitId: string;
  unit: Attribute | null;

  conversionRate: number;

  defaultCostPerUnit: number;
}

export interface FridgeItem extends Entity {
  name: string;

  categoryId: string | null;

  defaultUnitId: string;

  defaultShelfLifeDays: number | null;
  storageTip: string | null;

  isVerified: boolean;

  category?: Attribute | null;

  // defaultUnit?: Unit;
}
