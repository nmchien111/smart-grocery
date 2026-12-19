import {
  BaseRepository,
  IFindPaginationOptions,
} from "@/shared/base/BaseRepository";
import { User } from "@/database/models/User";
import { UserSelectFull, UserRelations } from "./user.select";
import { SelectQueryBuilder } from "typeorm";

export class UserRepository extends BaseRepository<User> {
  protected entityClass = User;
  protected selectedFields = UserSelectFull;
  protected relations = UserRelations;

  protected async extendQueryBuilder(
    qb: SelectQueryBuilder<User>,
    options: IFindPaginationOptions<User>,
  ): Promise<void> {
    super.extendQueryBuilder?.(qb, options);
    const alias = qb.alias;
    qb.andWhere(
      `(${alias}.username NOT ILIKE :admin OR ${alias}.username IS NULL)`,
      { admin: "%admin%" },
    );
  }

  async getSnapshot(id?: string | null): Promise<Partial<User> | null> {
    if (!id) return null;
    const user = await super.findById(id);
    if (!user) return null;
    return {
      name: user.name,
      email: user.email,
      phone: user.phone,
    };
  }
}
