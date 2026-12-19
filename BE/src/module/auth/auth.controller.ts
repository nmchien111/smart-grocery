import { Request, Response, NextFunction } from "express";
import { injectable, inject } from "inversify";
import { asyncHandler, sendResponse } from "@/shared/utils/controller.utils";
import { AuthService } from "./auth.service";
import logger from "@/shared/utils/logger";
import { AUTH_TYPES } from "./auth.types";
import { UnauthorizedError } from "@/shared/types/errors";
import { LoginDto, RegisterDto } from "./auth.validator";
import { RequestWithUser } from "@/shared/types/interfaces";
import { NOTIFICATION_TYPES, NotificationService } from "../notification";

@injectable()
export class AuthController {
  constructor(
    @inject(AUTH_TYPES.AuthService) private authService: AuthService,
    @inject(NOTIFICATION_TYPES.NotificationService)
    private notificationService: NotificationService,
  ) {}

  register = asyncHandler(
    async (req: Request, res: Response, next: NextFunction) => {
      try {
        const registerData: RegisterDto = req.body;
        const user = await this.authService.register(registerData);

        sendResponse({
          res,
          statusCode: 201,
          message: "Đăng ký thành công",
          data: user,
        });
      } catch (error) {
        logger.error("Error AuthController:[register]:", error);
        next(error);
      }
    },
  );

  login = asyncHandler(
    async (req: Request, res: Response, next: NextFunction) => {
      try {
        const loginData: LoginDto = req.body;
        const result = await this.authService.login(loginData, res);
        const { password: _password, ...userResponse } = result.user as any;

        sendResponse({
          res,
          data: userResponse,
        });
      } catch (error) {
        logger.error("Error AuthController:[login]:", error);
        next(error);
      }
    },
  );

  logout = asyncHandler(
    async (req: Request, res: Response, next: NextFunction) => {
      try {
        const userId = (req.user as any)?.userId;
        res.clearCookie("accessToken");
        res.clearCookie("refreshToken");

        if (userId) {
          await this.authService.logout(userId);
        }

        sendResponse({
          res,
          message: "Logged out successfully",
        });
      } catch (error) {
        logger.error("Error AuthController:[logout]:", error);
        next(error);
      }
    },
  );

  getCurrentUser = asyncHandler(
    async (req: RequestWithUser, res: Response, next: NextFunction) => {
      try {
        const userId = (req.user as any)?.userId;
        if (!userId) {
          throw new UnauthorizedError("User not authenticated");
        }
        const user = await this.authService.getCurrent(userId);
        sendResponse({ res, data: user });
      } catch (error) {
        logger.error("Error AuthController:[getCurrentUser]:", error);
        next(error);
      }
    },
  );

  changePassword = asyncHandler(
    async (req: Request, res: Response, next: NextFunction) => {
      try {
        const userId = (req.user as any)?.userId;
        if (!userId) {
          throw new UnauthorizedError("User not authenticated");
        }
        const { oldPassword, newPassword } = req.body;
        await this.authService.changePassword(userId, oldPassword, newPassword);
        sendResponse({ res });
      } catch (error) {
        logger.error("Error AuthController:[changePassword]:", error);
        next(error);
      }
    },
  );

  update = asyncHandler(
    async (req: Request, res: Response, next: NextFunction) => {
      try {
        const userId = (req.user as any)?.userId;
        if (!userId) {
          throw new UnauthorizedError("User not authenticated");
        }
        const result = await this.authService.update(userId, req.body);
        sendResponse({ res, data: result });
      } catch (error) {
        logger.error("Error AuthController:[update]:", error);
        next(error);
      }
    },
  );

  getUserNotifications = asyncHandler(
    async (req: Request, res: Response, next: NextFunction) => {
      try {
        const userId = (req.user as any)?.userId;
        if (!userId) {
          throw new UnauthorizedError("User not authenticated");
        }
        const { page = 1, size = 10 } = req.query;
        const notifications =
          await this.notificationService.getUserNotifications(
            userId,
            Number(page),
            Number(size),
          );

        res.status(200).json({
          success: true,
          message: "ok",
          data: notifications.data,
          pagination: {
            totalRecords: notifications.total,
            size: notifications.size,
            currentPage: notifications.page,
            totalPages: notifications.totalPages,
          },
          summary: {
            totalUnread: notifications.totalUnread,
          },
          timestamp: new Date().toISOString(),
        });
      } catch (error) {
        logger.error("Error AuthController:[getUserNotifications]:", error);
        next(error);
      }
    },
  );

  seenUserNotification = asyncHandler(
    async (req: Request, res: Response, next: NextFunction) => {
      try {
        const userId = (req.user as any)?.userId;
        if (!userId) {
          throw new UnauthorizedError("User not authenticated");
        }
        await this.notificationService.markManyAsRead(userId, req.body.ids);
        sendResponse({ res });
      } catch (error) {
        logger.error("Error AuthController:[seenUserNotification]:", error);
        next(error);
      }
    },
  );

  seenAllUserNotification = asyncHandler(
    async (req: Request, res: Response, next: NextFunction) => {
      try {
        const userId = (req.user as any)?.userId;
        if (!userId) {
          throw new UnauthorizedError("User not authenticated");
        }
        await this.notificationService.markAllAsRead(userId);
        sendResponse({ res });
      } catch (error) {
        logger.error("Error AuthController:[seenAllUserNotification]:", error);
        next(error);
      }
    },
  );
}
