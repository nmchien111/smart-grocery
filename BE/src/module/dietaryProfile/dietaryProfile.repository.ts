import {
  BaseRepository,
  IFindPaginationOptions,
} from "@/shared/base/BaseRepository";
import { UserDietaryProfile } from "@/database/models/UserDietaryProfile";
import {
  DietaryProfileSelectFull,
  DietaryProfileRelations,
} from "./dietaryProfile.select";
import { SelectQueryBuilder } from "typeorm";

export class DietaryProfileRepository extends BaseRepository<UserDietaryProfile> {
  protected entityClass = UserDietaryProfile;
  protected selectedFields = DietaryProfileSelectFull;
  protected relations = DietaryProfileRelations;
}
