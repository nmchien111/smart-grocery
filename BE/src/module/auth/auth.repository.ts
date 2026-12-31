import { injectable } from "inversify";
import { BaseRepository } from "@/shared/base/BaseRepository";
import { User } from "@/database/models/User";
import { Role, RoleCodeEnum } from "@/database/models/Role";
import DatabaseConfig from "@/config/database";
import { AuthRelations, AuthSelectFull } from "./auth.select";
import {
  findHouseholdRole,
  householdRoleNames,
} from "@/module/permission/householdRoles";

export interface CreateRegisteredUserInput {
  name: string;
  username: string;
  email: string;
  password: string;
  roleId: string;
  isActive: boolean;
  canLogin: boolean;
}

@injectable()
export class AuthRepository extends BaseRepository<User> {
  protected entityClass = User;
  protected selectedFields = AuthSelectFull;
  protected relations = AuthRelations;
  protected enableFileAttachment: boolean = false;

  private getSafeRepository() {
    const repo = this.getRepository();
    if (!repo) {
      throw new Error(
        "Repository not initialized - database connection may not be ready",
      );
    }
    return repo;
  }

  async findByIdentifier(identifier: string): Promise<User | null> {
    const repo = this.getSafeRepository();
    const trimmed = identifier.trim();
    const lower = trimmed.toLowerCase();

    if (trimmed.includes("@")) {
      return await repo.findOne({
        where: { email: lower },
        relations: AuthRelations,
        select: { ...AuthSelectFull, password: true },
      });
    }

    return await repo.findOne({
      where: [{ username: trimmed }, { phone: trimmed }],
      relations: AuthRelations,
      select: { ...AuthSelectFull, password: true },
    });
  }

  async findByIdWithPassword(userId: string): Promise<User | null> {
    const repo = this.getSafeRepository();
    return await repo.findOne({
      where: { id: userId },
      select: {
        id: true,
        password: true,
        isActive: true,
        canLogin: true,
      },
    });
  }

  async findByEmail(email: string): Promise<User | null> {
    const repo = this.getSafeRepository();
    return await repo.findOne({
      where: { email: email.trim().toLowerCase() },
    });
  }

  async findByUsername(username: string): Promise<User | null> {
    const repo = this.getSafeRepository();
    return await repo.findOne({
      where: { username: username.trim() },
    });
  }

  async findByPhone(phone: string): Promise<User | null> {
    const repo = this.getSafeRepository();
    return await repo.findOne({
      where: { phone: phone.trim() },
    });
  }

  async findDefaultUserRole(): Promise<Role> {
    return findHouseholdRole(DatabaseConfig.manager, RoleCodeEnum.NO_HOUSEHOLD);
  }

  async createRegisteredUser(input: CreateRegisteredUserInput): Promise<User> {
    const repo = this.getSafeRepository();
    const entity = repo.create({
      name: input.name,
      username: input.username,
      email: input.email,
      password: input.password,
      roleId: input.roleId,
      isActive: input.isActive,
      canLogin: input.canLogin,
      onboardingRequired: true,
    });
    return await repo.save(entity);
  }
}
