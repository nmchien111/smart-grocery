import { injectable, inject } from "inversify";
import { Request } from "express";
import { BaseService } from "@/shared/base/BaseService";
import { UserRepository } from "./user.repository";
import { User } from "@/database/models/User";
import { DeepPartial, EntityManager } from "typeorm";
import { AuthUtils } from "@/shared/utils/auth.utils";
import { USER_TYPES } from "./user.types";
import { BadRequestError, ForbiddenError } from "@/shared/types/errors";
import { ErrorsMessages } from "@/shared/constants/errors";
import { isSystemAdmin } from "@/shared/middleware/permission.middleware";

@injectable()
export class UserService extends BaseService<User> {
  protected repository: UserRepository;
  protected uniqueFields: (keyof User)[] = [
    "username",
    "email",
    "phone",
    "code",
  ];
  protected searchableFields = ["name", "code", "phone", "email"];

  constructor(
    @inject(USER_TYPES.UserRepository)
    repository: UserRepository,
  ) {
    super();
    this.repository = repository;
  }

  protected async attachMoreDataToEntities(users: User[]): Promise<void> {
    const memberships = await this.repository.findActiveMemberships(users.map((user) => user.id));
    const households = new Map(
      memberships.map(({ userId, household }) => [
        userId,
        household ? { id: household.id, name: household.name } : null,
      ]),
    );
    for (const user of users) {
      Object.assign(user, { household: households.get(user.id) ?? null });
    }
  }

  private normalizeUserInput(data: DeepPartial<User>): void {
    if (typeof data.email === "string") {
      data.email = data.email.trim().toLowerCase() || null;
    }
    if (typeof data.username === "string") {
      data.username = data.username.trim() || null;
    }
    if (typeof data.phone === "string") {
      data.phone = data.phone.trim() || null;
    }
  }

  private async assertCanAssignRole(
    roleId: string | null | undefined,
    req?: Request,
  ): Promise<void> {
    if (roleId === undefined) return;

    const actor = (req as any)?.user;
    if (!isSystemAdmin(actor)) {
      throw new ForbiddenError(
        "Không có quyền gán hoặc thay đổi vai trò tài khoản",
      );
    }
  }

  async validateBeforeCreate(
    data: DeepPartial<User>,
    manager?: EntityManager,
    req?: Request,
  ): Promise<void> {
    this.normalizeUserInput(data);
    await this.assertCanAssignRole(data.roleId, req);

    if (data.password) {
      data.password = await AuthUtils.hashPassword(data.password);
    }
  }

  async validateBeforeUpdate(
    id: string,
    data: Partial<User>,
    manager: EntityManager,
    req?: Request,
  ): Promise<void> {
    this.normalizeUserInput(data);

    if ("password" in data && data.password) {
      data.password = await AuthUtils.hashPassword(data.password);
    } else {
      delete (data as any).password;
    }

    await this.assertCanAssignRole(data.roleId, req);
  }

  async validateBeforeDelete(
    data: Partial<User>,
    manager: EntityManager,
    req?: Request,
  ): Promise<void> {
    if (data.isDefault) {
      throw new BadRequestError(`id.${ErrorsMessages.default}`);
    }
  }
}
