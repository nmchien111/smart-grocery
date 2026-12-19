/**
 * @file role_model.ts
 * @description Định nghĩa kiểu dữ liệu cho vai trò (role) và quyền truy cập (permission) trong hệ thống.
 * Bao gồm:
 * - Các loại quyền có thể cấp (create, read, update, approve, delete)
 * - Các module được phân quyền (purchase_order, contract, payment)
 * - Kiểu dữ liệu Role chứa thông tin vai trò và các quyền tương ứng theo module
 * - Kiểu RoleQuery để truy vấn danh sách vai trò
 * - Kiểu RoleResponse để định dạng phản hồi API
 */

import { Entity } from "@/shared/base/entity";
import { RoleTypeEnum } from "@/shared/constants/enum";
import { PermissionStructure } from "@/shared/constants/permission";
import { ApiRequestQuery } from "@/shared/interfaces/api";

// import { EntityWithUser } from "./entityWithUser";

export interface RoleQuery extends ApiRequestQuery {
  storeId?: string;
}

export interface Role extends Entity {
  name: string;
  permissions: PermissionStructure;
  userCount?: number;
  type: RoleTypeEnum; // company, branch, custom
}
