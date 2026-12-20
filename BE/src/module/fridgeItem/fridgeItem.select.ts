import { FridgeItem } from "@/database/models/FridgeItem";
import { BaseSelect } from "@/shared/base/BaseSelect";
import { FindOptionsRelations, FindOptionsSelect } from "typeorm";

export const FridgeItemSelectBasic: FindOptionsSelect<FridgeItem> = {
  ...BaseSelect,

};

export const FridgeItemSelectFull: FindOptionsSelect<FridgeItem> = {
  ...FridgeItemSelectBasic,

};

export const FridgeItemRelations: FindOptionsRelations<FridgeItem> = {

};
