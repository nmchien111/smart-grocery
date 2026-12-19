// // shared/middleware/product-context.middleware.ts
// import { Request, Response, NextFunction } from "express";
// import { StockTypeEnum, WarehouseTransactionTypeEnum } from "../constants/enum";

// export type ProductModule = "sku" | "material";

// export interface ProductContext {
//   module: ProductModule;
//   stockType: ProductModule;
// }

// declare module "express-serve-static-core" {
//   interface Request {
//     productContext?: ProductContext;
//   }
// }

// export const productContextMiddleware =
//   (module: ProductModule, type?: WarehouseTransactionTypeEnum) =>
//   (req: Request, _res: Response, next: NextFunction) => {
//     req.productContext = {
//       module,
//       stockType: module,
//     };

//     // OPTIONAL: nếu bạn muốn service nhận type từ body/query
//     const mappedType = module === "sku" ? StockTypeEnum.SKU : StockTypeEnum.MATERIAL;

//     if (req.method === "GET") {
//       const newQuery = Object.assign({}, req.query as any);
//       if (!newQuery.stockType) newQuery.stockType = mappedType;
//       if (!newQuery.type && type) newQuery.type = type;
//       Object.defineProperty(req, "query", {
//         value: newQuery,
//         writable: true,
//         enumerable: true,
//         configurable: true,
//       });
//     } else {
//       const newBody = Object.assign({}, req.body as any);
//       if (!newBody.stockType) newBody.stockType = mappedType;
//       if (!newBody.type && type) newBody.type = type;
//       if (newBody.lines && newBody.lines.length > 0) {
//         newBody.lines = newBody.lines.map((detail: any) => ({ ...detail, stockType: newBody.stockType, type }));
//       }
//       Object.defineProperty(req, "body", {
//         value: newBody,
//         writable: true,
//         enumerable: true,
//         configurable: true,
//       });
//     }

//     next();
//   };
