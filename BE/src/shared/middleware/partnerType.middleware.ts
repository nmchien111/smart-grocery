// // shared/middleware/product-context.middleware.ts
// import { Request, Response, NextFunction } from "express";
// import { CustomerTypeEnum } from "../constants/enum";

// export type PartnerModule = "customer" | "supplier";

// export interface PartnerContext {
//   module: PartnerModule;
// }

// declare module "express-serve-static-core" {
//   interface Request {
//     partnerContext?: PartnerContext;
//   }
// }

// export const partnerContextMiddleware =
//   (module: PartnerModule) => (req: Request, _res: Response, next: NextFunction) => {
//     req.partnerContext = {
//       module,
//     };

//     // OPTIONAL: nếu bạn muốn service nhận type từ body/query
//     const mappedType = module === "customer" ? CustomerTypeEnum.CUSTOMER : CustomerTypeEnum.SUPPLIER;

//     if (req.method === "GET") {
//       const newQuery = Object.assign({}, req.query as any);
//       if (!newQuery.type) newQuery.type = mappedType;
//       Object.defineProperty(req, "query", {
//         value: newQuery,
//         writable: true,
//         enumerable: true,
//         configurable: true,
//       });
//     } else {
//       const newBody = Object.assign({}, req.body as any);
//       if (!newBody.type) newBody.type = mappedType;
//       if (newBody.lines && newBody.lines.length > 0) {
//         newBody.lines = newBody.lines.map((detail: any) => ({ ...detail, type: newBody.type }));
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
