import { container } from "@/config/container";
import { ATTRIBUTE_TYPES } from "@/module/attribute/attribute.types";
import { USER_TYPES } from "@/module/user/user.types";
import { PERMISSION_TYPES } from "@/module/permission/permission.types";

/**
 * Factory để tạo repository map cho tenant entities
 * Tự động lấy tất cả repositories từ inversify container
 */
export class RepositoryFactory {
  private static repoMap: Record<string, any> | null = null;

  /**
   * Lấy tất cả tenant repositories
   * Map entity name -> repository instance
   */
  static getRepositories(): Record<string, any> {
    // Cache lại để không phải get nhiều lần
    if (this.repoMap) {
      return this.repoMap;
    }

    this.repoMap = {
      Attribute: container.get(ATTRIBUTE_TYPES.AttributeRepository),
      User: container.get(USER_TYPES.UserRepository),
      Role: container.get(PERMISSION_TYPES.PermissionRepository),
    };

    return this.repoMap;
  }

  /**
   * Reset cache (dùng khi cần refresh repositories)
   */
  static reset(): void {
    this.repoMap = null;
  }
}
