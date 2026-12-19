// import { Store } from "@/database/models/Store";
// import { Request, Response, NextFunction } from "express";
// import logger from "../utils/logger";
// import { BadRequestError, UnauthorizedError } from "../types/errors";
// import DatabaseConfig from "@/config/database";
// import { ErrorsMessages } from "../constants/errors";
// import { StoreUser } from "@/database/models/store/StoreUser";
// import { createFullPermissions } from "./permission.middleware";

// /**
//  * Extended Request interface with store information
//  */
// export interface RequestWithStore extends Request {
//   store?: Store;
// }

// /**
//  * Store Resolver Middleware
//  * Xác định store từ request và attach store DataSource vào request
//  */
// export const storeResolver = async (
//   req: Request,
//   res: Response,
//   next: NextFunction,
// ): Promise<void> => {
//   try {
//     const storeCode = req.headers["x-store-code"];

//     if (!storeCode || typeof storeCode !== "string") {
//       throw new BadRequestError("X-Store-Code header is required");
//     }

//     const storeRepo = DatabaseConfig.getRepository(Store);
//     const store = await storeRepo.findOne({ where: { code: storeCode } });

//     if (!store) {
//       throw new BadRequestError(`Store '${storeCode}' not found`);
//     }

//     if (!store.isActive) {
//       throw new UnauthorizedError(`Store '${storeCode}' is inactive`);
//     }

//     req.store = store;
//     req.storeCode = storeCode;

//     next();
//   } catch (error) {
//     next(error);
//   }
// };

// export const storeAuthorization = async (
//   req: Request,
//   res: Response,
//   next: NextFunction,
// ): Promise<void> => {
//   try {
//     // System admin bypass
//     const user = req.user;
//     if (user?.username === "admin") {
//       req.permissions = createFullPermissions();
//       return next();
//     }

//     const store = req.store;
//     const userId = user?.userId;

//     if (!store || !userId) {
//       throw new UnauthorizedError("Store context required");
//     }

//     const storeUserRepo = DatabaseConfig.getRepository(StoreUser);

//     const storeUser = await storeUserRepo.findOne({
//       where: {
//         storeId: store.id,
//         userId,
//       },
//       relations: {
//         role: true,
//       },
//     });

//     if (!storeUser) {
//       throw new UnauthorizedError("No access to this store");
//     }

//     req.permissions = storeUser.role?.permissions || {};
//     next();
//   } catch (error) {
//     next(error);
//   }
// };

// /**
//  * Optional Store Resolver
//  * Tương tự storeResolver nhưng không bắt buộc phải có store
//  * Sử dụng cho các API có thể hoạt động với hoặc không có store context
//  */
// export const optionalStoreResolver = async (
//   req: RequestWithStore,
//   res: Response,
//   next: NextFunction,
// ): Promise<void> => {
//   try {
//     // 1. Lấy store identifier từ nhiều nguồn
//     const storeCode = req.headers["x-store-code"];

//     if (!storeCode || typeof storeCode !== "string") {
//       throw new BadRequestError("X-Store-Code header is required");
//     }

//     const userJwt = req.user;

//     if (!storeCode) {
//       // Không có store code, tiếp tục mà không set store
//       return next();
//     }

//     // 2. Lấy thông tin store từ master DB
//     const storeRepo = DatabaseConfig.getRepository(Store);

//     // Query with LOWER() for case-insensitive match
//     const store = await storeRepo.findOne({
//       where: { code: storeCode },
//     });

//     if (store) {
//       req.store = store;
//       req.storeCode = storeCode; // Use normalized lowercase storeCode
//     }

//     next();
//   } catch (error) {
//     // Nếu có lỗi, vẫn tiếp tục (vì optional)
//     logger.warn("Optional store resolver error:", error);
//     next();
//   }
// };
