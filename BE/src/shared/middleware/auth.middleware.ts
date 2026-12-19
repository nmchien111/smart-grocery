import { Request, Response, NextFunction } from "express";
import jwt from "jsonwebtoken";
import { UnauthorizedError } from "@/shared/types/errors";

//import { createFullPermissions } from "./permission.middleware";
import logger from "../utils/logger";
import { config } from "@/config/env";
import { AuthUtils } from "../utils/auth.utils";
import { JwtPayload } from "../types/interfaces";
import DatabaseConfig from "@/config/database";
import { User } from "@/database/models/User";

// export const authenticate = (
//   req: Request,
//   res: Response,
//   next: NextFunction,
// ): void => {
//   try {
//     const refreshToken = req.cookies?.refreshToken;

//     if (!refreshToken) {
//       next(new UnauthorizedError("Invalid or expired token"));
//     } else {
//       const accessToken = req.cookies?.accessToken;

//       if (accessToken) {
//         const decoded = jwt.verify(
//           accessToken,
//           config.JWT_ACCESS_SECRET,
//         ) as JwtPayload;
//         req.user = decoded;
//         next();
//       } else {
//         const decoded = jwt.verify(
//           refreshToken,
//           config.JWT_REFRESH_SECRET,
//         ) as JwtPayload;

//         const accessToken = AuthUtils.generateAccessToken({
//           userId: decoded.userId,
//           username: decoded.username,
//         });

//         // set new access token in cookies
//         AuthUtils.setTokenCookies(res, { accessToken, refreshToken });

//         req.user = decoded;

//         next();
//       }
//     }
//   } catch (error) {
//     // Continue without user for optional auth
//     next(new UnauthorizedError("Invalid or expired token"));
//   }
// };

export const authenticate = (
  req: Request,
  res: Response,
  next: NextFunction,
): void => {
  try {
    const refreshToken = req.cookies?.refreshToken;
    const accessToken = req.cookies?.accessToken;

    if (!refreshToken && !accessToken) {
      throw new UnauthorizedError("Authentication required");
    }

    // Ưu tiên access token
    if (accessToken) {
      const decoded = jwt.verify(
        accessToken,
        config.JWT_ACCESS_SECRET,
      ) as JwtPayload;

      req.user = decoded;
      return next();
    }

    // Fallback sang refresh token
    const decoded = jwt.verify(
      refreshToken,
      config.JWT_REFRESH_SECRET,
    ) as JwtPayload;

    const newAccessToken = AuthUtils.generateAccessToken({
      userId: decoded.userId,
      username: decoded.username,
    });

    AuthUtils.setTokenCookies(res, {
      accessToken: newAccessToken,
      refreshToken,
    });

    req.user = decoded;
    next();
  } catch (error) {
    next(new UnauthorizedError("Invalid or expired token"));
  }
};

// export const authorization = async (
//   req: Request,
//   res: Response,
//   next: NextFunction,
// ): Promise<void> => {
//   try {
//     const userId = req.user?.userId;
//     if (!userId) {
//       throw new UnauthorizedError("User ID not found in token");
//     }

//     // Lấy thông tin user từ database
//     const userRepo = DatabaseConfig.getRepository(User);
//     const user = await userRepo.findOne({
//       where: { id: userId },
//       relations: {
//         storeUsers: {
//           store: true,
//         },
//         Role: true,
//       },
//     });

//     if (!user) {
//       throw new UnauthorizedError("User not found");
//     }

//     req.permissions = user?.Role?.permissions || {};

//     next();
//   } catch (error) {
//     logger.error("Authorization error:", error);
//     next(new UnauthorizedError("Invalid or expired token"));
//   }
// };
export const authorization = async (
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> => {
  try {
    const userId = req.user?.userId;
    if (!userId) {
      throw new UnauthorizedError("User not authenticated");
    }

    const userRepo = DatabaseConfig.getRepository(User);

    const user = await userRepo.findOne({
      where: { id: userId },
      relations: {
        role: true,
      },
    });

    if (!user) {
      throw new UnauthorizedError("User not found");
    }

    req.permissions = user.role?.permissions || {};
    if (req.method === "POST") {
      req.body.creatorId = userId;
      if (req.body.lines && req.body.lines.length > 0) {
        req.body.lines = req.body.lines.map((line: any) => ({
          ...line,
          creatorId: userId,
        }));
      }
    }
    if (req.method === "PUT") req.body.updaterId = userId;

    next();
  } catch (error) {
    logger.error("Authorization error:", error);
    next(new UnauthorizedError("Authorization failed"));
  }
};
