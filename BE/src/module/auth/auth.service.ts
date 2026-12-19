import { injectable, inject } from "inversify";
import { BaseService } from "@/shared/base/BaseService";
import { LoginDto } from "./auth.validator";
import { AuthUtils } from "@/shared/utils/auth.utils";
import { AuthTokens } from "@/shared/types/interfaces";
import {
  UnauthorizedError,
  NotFoundError,
  BadRequestError,
} from "@/shared/types/errors";
import { Request, Response } from "express";
import { AuthRepository } from "./auth.repository";
import { AuthRelations, AuthSelectFull } from "./auth.select";
import { User } from "@/database/models/User";
import { ErrorsMessages } from "@/shared/constants/errors";
import { AUTH_TYPES } from "./auth.types";
import { WarehouseName } from "@/shared/constants/enum";
import { createFullPermissions } from "@/shared/middleware/permission.middleware";

@injectable()
export class AuthService extends BaseService<User> {
  protected repository: AuthRepository;
  protected relations = AuthRelations;
  protected selectedFields = AuthSelectFull;
  constructor(
    @inject(AUTH_TYPES.AuthRepository)
    authRepository: AuthRepository,
  ) {
    super();
    this.repository = authRepository;
  }

  async login(
    loginData: LoginDto,
    res: Response,
  ): Promise<{ user: User; tokens: AuthTokens }> {
    // Find user by email
    const user = await this.repository.findByIdentifier(loginData.identifier);
    if (!user) {
      throw new UnauthorizedError("Invalid credentials", {
        field: "identifier",
        code: ErrorsMessages.not_found,
      });
    }

    if (!user.canLogin) throw new BadRequestError("User can not login");

    // Check password
    const isPasswordValid = await AuthUtils.comparePassword(
      loginData.password,
      user.password as string,
    );
    if (!isPasswordValid) {
      throw new UnauthorizedError("Invalid credentials", {
        field: "password",
        code: ErrorsMessages.incorrect,
      });
    }

    // Generate tokens
    const tokens = AuthUtils.generateTokens({
      userId: user.id,
      username: user.username!,
    });

    AuthUtils.setTokenCookies(res, tokens);

    return { user, tokens };
  }

  async logout(userId: string): Promise<void> {
    await this.repository.updateRefreshToken(userId, null);
  }

  async getCurrent(userId: string) {
    const user = await this.repository.findById(userId);
    if (!user) {
      throw new NotFoundError("User not found");
    }
    let permissions = user.role?.permissions || {};
    // let permissions: PermissionStructure = {};
    if (user.username === "admin") {
      // Admin có toàn quyền
      permissions = createFullPermissions();
    }

    return {
      ...user,
      permissions,
    };
  }

  async changePassword(
    userId: string,
    oldPassword: string,
    newPassword: string,
  ): Promise<void> {
    const user = await this.repository.findById(userId);
    if (!user) {
      throw new NotFoundError("User not found");
    }
    const isOldPasswordValid = await AuthUtils.comparePassword(
      oldPassword,
      user.password as string,
    );

    if (!isOldPasswordValid) {
      throw new BadRequestError("Mật khẩu cũ không chính xác");
    }
    const newHashedPassword = await AuthUtils.hashPassword(newPassword);
    await this.repository.getRepository().update(userId, {
      password: newHashedPassword,
    } as any);
  }
}
