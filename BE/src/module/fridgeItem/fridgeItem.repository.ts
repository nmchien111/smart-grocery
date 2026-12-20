import {
  BaseRepository,
  IFindPaginationOptions,
} from "@/shared/base/BaseRepository";
import { FridgeItem } from "@/database/models/FridgeItem";
import { FridgeItemSelectFull, FridgeItemRelations } from "./fridgeItem.select";
import { SelectQueryBuilder } from "typeorm";

export class FridgeItemRepository extends BaseRepository<FridgeItem> {
  protected entityClass = FridgeItem;
  protected selectedFields = FridgeItemSelectFull;
  protected relations = FridgeItemRelations;


}
