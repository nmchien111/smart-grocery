import { UserDietaryProfile } from "@/database/models/UserDietaryProfile";
import { BaseSelect } from "@/shared/base/BaseSelect";
import { FindOptionsRelations, FindOptionsSelect } from "typeorm";

export const DietaryProfileSelectBasic: FindOptionsSelect<UserDietaryProfile> = {
  ...BaseSelect,

};

export const DietaryProfileSelectFull: FindOptionsSelect<UserDietaryProfile> = {
  ...DietaryProfileSelectBasic,

};

export const DietaryProfileRelations: FindOptionsRelations<UserDietaryProfile> = {

};
