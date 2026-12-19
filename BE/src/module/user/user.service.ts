import { injectable, inject } from "inversify";
import { Request } from "express";
import { BaseService } from "@/shared/base/BaseService";
import { UserRepository } from "./user.repository";
import { User } from "@/database/models/User";
import { DeepPartial, EntityManager } from "typeorm";
import { AuthUtils } from "@/shared/utils/auth.utils";
import { USER_TYPES } from "./user.types";
import { BadRequestError } from "@/shared/types/errors";
import { ErrorsMessages } from "@/shared/constants/errors";

@injectable()
export class UserService extends BaseService<User> {
  protected repository: UserRepository;
  protected uniqueFields: (keyof User)[] = ["username", "email", "phone", "code"];
  protected searchableFields = ["name", "code", "phone", "email"];

  constructor(
    @inject(USER_TYPES.UserRepository)
    repository: UserRepository,
  ) {
    super();
    this.repository = repository;
  }

  async validateBeforeCreate(data: DeepPartial<User>, manager?: EntityManager, req?: Request): Promise<void> {
    if (data.password) {
      const passwordHash = await AuthUtils.hashPassword(data.password);
      data.password = passwordHash;
    }
  }

  async validateBeforeUpdate(id: string, data: Partial<User>, manager: EntityManager, req?: Request): Promise<void> {
    if (data.canLogin === false) data.username = null;
  }

  async validateBeforeDelete(data: Partial<User>, manager: EntityManager, req?: Request): Promise<void> {
    if (data.isDefault) {
      throw new BadRequestError(`id.${ErrorsMessages.default}`);
    }
  }
}
