import { injectable, inject } from "inversify";
import { Response } from "express";
import { BaseService } from "@/shared/base/BaseService";
import { LoginDto, RegisterDto } from "./auth.validator";
import { AuthUtils } from "@/shared/utils/auth.utils";
import DatabaseConfig from "@/config/database";
import { AuthTokens } from "@/shared/types/interfaces";
import {
  UnauthorizedError,
  NotFoundError,
  BadRequestError,
  ForbiddenError,
  ConflictError,
  InternalServerError,
} from "@/shared/types/errors";
import { AuthRepository } from "./auth.repository";
import { AuthRelations, AuthSelectFull } from "./auth.select";
import { User } from "@/database/models/User";
import { ErrorsMessages } from "@/shared/constants/errors";
import { AUTH_TYPES } from "./auth.types";
import {
  createFullPermissions,
  isSystemAdmin,
} from "@/shared/middleware/permission.middleware";
import { RoleCodeEnum } from "@/database/models/Role";
import { findHouseholdRole } from "@/module/permission/householdRoles";

export interface RegisterUserDto {
  id: string;
  name: string;
  username: string | null;
  email: string | null;
}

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

  async register(registerData: RegisterDto): Promise<RegisterUserDto> {
    const normalizedEmail = registerData.email.trim().toLowerCase();
    const normalizedUsername = registerData.username.trim();
    const normalizedName = registerData.name.trim();

    const [existingEmail, existingUsername] = await Promise.all([
      this.repository.findByEmail(normalizedEmail),
      this.repository.findByUsername(normalizedUsername),
    ]);

    if (existingEmail) {
      throw new ConflictError("Email đã được sử dụng");
    }
    if (existingUsername) {
      throw new ConflictError("Tên đăng nhập đã được sử dụng");
    }

    const userRole = await findHouseholdRole(
      DatabaseConfig.manager,
      RoleCodeEnum.NO_HOUSEHOLD,
    );
    if (!userRole) {
      throw new InternalServerError(
        "Thiếu cấu hình vai trò mặc định no_household trong hệ thống",
      );
    }

    const hashedPassword = await AuthUtils.hashPassword(registerData.password);

    try {
      const created = await this.repository.createRegisteredUser({
        name: normalizedName,
        username: normalizedUsername,
        email: normalizedEmail,
        password: hashedPassword,
        roleId: userRole.id,
        isActive: true,
        canLogin: true,
      });

      return {
        id: created.id,
        name: created.name,
        username: created.username,
        email: created.email,
      };
    } catch (error: any) {
      const pgCode = error?.code || error?.driverError?.code;
      if (pgCode === "23505") {
        throw new ConflictError("Username hoặc email đã tồn tại");
      }
      throw error;
    }
  }

  async login(
    loginData: LoginDto,
    res: Response,
  ): Promise<{ user: User; tokens: AuthTokens }> {
    const user = await this.repository.findByIdentifier(loginData.identifier);
    if (!user) {
      throw new UnauthorizedError("Invalid credentials", {
        field: "identifier",
        code: ErrorsMessages.not_found,
      });
    }

    if (!user.isActive) {
      throw new ForbiddenError("Tài khoản đã bị vô hiệu hóa");
    }

    if (!user.canLogin) {
      throw new ForbiddenError("Tài khoản không được phép đăng nhập");
    }

    if (!user.password) {
      throw new UnauthorizedError("Invalid credentials", {
        field: "password",
        code: ErrorsMessages.incorrect,
      });
    }

    const isPasswordValid = await AuthUtils.comparePassword(
      loginData.password,
      user.password,
    );
    if (!isPasswordValid) {
      throw new UnauthorizedError("Invalid credentials", {
        field: "password",
        code: ErrorsMessages.incorrect,
      });
    }

    const tokens = AuthUtils.generateTokens({
      userId: user.id,
      username: user.username!,
    });

    AuthUtils.setTokenCookies(res, tokens);
    return { user, tokens };
  }

  async logout(_userId: string): Promise<void> {
    // Thu hồi phiên theo thiết bị sẽ nối vào bảng UserSession ở Bước 2.
  }

  async getCurrent(userId: string) {
    const user = await this.repository.findById(userId);
    if (!user) {
      throw new NotFoundError("User not found");
    }

    let permissions = user.role?.permissions || {};
    if (isSystemAdmin(user)) {
      permissions = createFullPermissions();
    }

    return {
      id: user.id,
      code: user.code,
      name: user.name,
      username: user.username,
      email: user.email,
      phone: user.phone,
      isActive: user.isActive,
      canLogin: user.canLogin,
      roleId: user.roleId,
      role: user.role,
      permissions,
    };
  }

  async changePassword(
    userId: string,
    oldPassword: string,
    newPassword: string,
  ): Promise<void> {
    const user = await this.repository.findByIdWithPassword(userId);
    if (!user) {
      throw new NotFoundError("User not found");
    }

    if (!user.isActive) {
      throw new ForbiddenError("Tài khoản đã bị vô hiệu hóa");
    }

    if (!user.canLogin) {
      throw new ForbiddenError("Tài khoản không được phép đăng nhập");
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
