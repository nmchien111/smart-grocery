import { Request, Response, NextFunction } from "express";
import jwt, { TokenExpiredError } from "jsonwebtoken";
import { ForbiddenError, UnauthorizedError } from "@/shared/types/errors";
import logger from "../utils/logger";
import { config } from "@/config/env";
import { AuthUtils } from "../utils/auth.utils";
import { JwtPayload } from "../types/interfaces";
import DatabaseConfig from "@/config/database";
import { User } from "@/database/models/User";
import { RoleTypeEnum } from "@/database/models/Role";

interface ActiveRoleSnapshot {
  id: string;
  name: string;
  code: string;
  type: RoleTypeEnum;
  permissions?: Record<string, string[]>;
}

interface ActiveUserSnapshot {
  id: string;
  username: string | null;
  email: string | null;
  isActive: boolean;
  canLogin: boolean;
  roleId: string | null;
  role: ActiveRoleSnapshot | null;
}

const loadActiveUser = async (userId: string): Promise<ActiveUserSnapshot> => {
  const userRepo = DatabaseConfig.getRepository(User);
  const user = await userRepo.findOne({
    where: { id: userId },
    relations: { role: true },
    select: {
      id: true,
      username: true,
      email: true,
      isActive: true,
      canLogin: true,
      roleId: true,
      role: {
        id: true,
        name: true,
        code: true,
        type: true,
        permissions: true,
      },
    },
  });

  if (!user) {
    throw new UnauthorizedError("User not found");
  }

  if (!user.isActive || !user.canLogin) {
    throw new ForbiddenError("Tài khoản đã bị vô hiệu hóa");
  }

  return user as unknown as ActiveUserSnapshot;
};

// Tạm khóa đối chiếu refreshToken trong DB vì User entity chưa có cột refreshToken
// và login chưa lưu token. Khi bật lại ở Bước 2, thêm cột + migration rồi đối chiếu
// user.refreshToken === refreshToken trước khi cấp mới accessToken.
const refreshSessionFromCookie = async (
  refreshToken: string | undefined,
  res: Response,
): Promise<{ payload: JwtPayload; user: ActiveUserSnapshot }> => {
  if (!refreshToken) {
    throw new UnauthorizedError("Authentication required");
  }

  const decoded = jwt.verify(
    refreshToken,
    config.JWT_REFRESH_SECRET,
  ) as JwtPayload;

  const user = await loadActiveUser(decoded.userId);

  const payload: JwtPayload = {
    userId: user.id,
    username: user.username ?? "",
  };

  const newAccessToken = AuthUtils.generateAccessToken(payload);
  AuthUtils.setTokenCookies(res, {
    accessToken: newAccessToken,
    refreshToken,
  });

  return { payload, user };
};

export const authenticate = async (
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> => {
  try {
    const accessToken: string | undefined = req.cookies?.accessToken;
    const refreshToken: string | undefined = req.cookies?.refreshToken;

    if (!accessToken && !refreshToken) {
      return next(new UnauthorizedError("Authentication required"));
    }

    if (accessToken) {
      try {
        const decoded = jwt.verify(
          accessToken,
          config.JWT_ACCESS_SECRET,
        ) as JwtPayload;

        const user = await loadActiveUser(decoded.userId);
        req.user = {
          ...decoded,
          userId: user.id,
          username: user.username ?? "",
          role: user.role ?? undefined,
        } as any;
        req.permissions = user.role?.permissions || {};
        return next();
      } catch (err) {
        if (!(err instanceof TokenExpiredError) || !refreshToken) {
          return next(new UnauthorizedError("Invalid or expired token"));
        }
      }
    }

    const { payload, user } = await refreshSessionFromCookie(refreshToken, res);
    req.user = {
      ...payload,
      role: user.role ?? undefined,
    } as any;
    req.permissions = user.role?.permissions || {};
    return next();
  } catch (error: any) {
    if (error instanceof ForbiddenError || error instanceof UnauthorizedError) {
      return next(error);
    }
    logger.error("Authentication error:", error);
    return next(new UnauthorizedError("Invalid or expired token"));
  }
};

export const authorization = async (
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> => {
  try {
    const userId = req.user?.userId;
    if (!userId) {
      return next(new UnauthorizedError("User not authenticated"));
    }

    const user = await loadActiveUser(userId);
    req.user = {
      ...(req.user as any),
      userId: user.id,
      username: user.username ?? "",
      role: user.role ?? undefined,
    };
    req.permissions = user.role?.permissions || {};

    if (req.method === "POST" && req.body && typeof req.body === "object") {
      req.body.creatorId = userId;
    }
    if (req.method === "PUT" && req.body && typeof req.body === "object") {
      req.body.updaterId = userId;
    }

    return next();
  } catch (error: any) {
    if (error instanceof ForbiddenError || error instanceof UnauthorizedError) {
      return next(error);
    }
    logger.error("Authorization error:", error);
    return next(new UnauthorizedError("Authorization failed"));
  }
};
