import { DatabaseConfig } from "@/config/database";
import { PermissionStructure, Role, RoleTypeEnum } from "../models/Role";
import { User } from "../models/User";
import { AttributeTypeEnum } from "@/shared/constants/enum";
import { AuthUtils } from "@/shared/utils/auth.utils";
import { createFullPermissions } from "@/shared/middleware/permission.middleware";

export class DatabaseSeeder {
  static async run(): Promise<void> {
    console.log("🌱 Starting database seeding...");

    try {
      await DatabaseConfig.initialize();
      await DatabaseConfig.transaction(async (manager) => {
        const roleRepo = manager.getRepository(Role);
        const userRepo = manager.getRepository(User);

        const defaultRoles: Array<{
          name: string;
          type: RoleTypeEnum;
          permissions: PermissionStructure;
        }> = [
          {
            name: "Quản trị viên hệ thống",
            type: RoleTypeEnum.SYSTEM,
            permissions: createFullPermissions(),
          },
          {
            name: "Người dùng",
            type: RoleTypeEnum.USER,
            permissions: {
              household: ["create", "read", "update"],
            },
          },
        ];

        const roleMap = new Map<RoleTypeEnum, Role>();

        for (const role of defaultRoles) {
          const existing = await roleRepo.findOne({
            where: { type: role.type },
            withDeleted: true,
          });
          if (existing?.deletedAt) {
            throw new Error(
              `Role ${role.type} đã bị soft-delete; không tự khôi phục`,
            );
          }
          if (!existing) {
            const saved = await roleRepo.save(roleRepo.create(role));
            roleMap.set(role.type, saved);
            console.log(`✅ Created role: ${role.type}`);
          } else {
            roleMap.set(role.type, existing);
            console.log(`✅ Role already exists: ${role.type}`);
          }
        }

        const systemRole = roleMap.get(RoleTypeEnum.SYSTEM);
        if (!systemRole) {
          throw new Error("Không tìm thấy role SYSTEM để gán cho admin tổng");
        }

        await this.seedSuperAdmin(userRepo, systemRole.id);
      });
    } catch (error) {
      console.error("❌ Database seeding failed:", error);
      throw error;
    } finally {
      await DatabaseConfig.destroy();
    }
  }

  private static async seedSuperAdmin(
    userRepo: ReturnType<typeof DatabaseConfig.manager.getRepository<User>>,
    systemRoleId: string,
  ): Promise<void> {
    const email = (process.env.SEED_ADMIN_EMAIL || "admin@local.dev")
      .trim()
      .toLowerCase();
    const username = (process.env.SEED_ADMIN_USERNAME || "admin")
      .trim()
      .toLowerCase();
    const password = process.env.SEED_ADMIN_PASSWORD || "123456";
    const name = (process.env.SEED_ADMIN_NAME || "Quản trị viên tổng").trim();

    if (Buffer.byteLength(password, "utf8") > 72) {
      throw new Error(
        "SEED_ADMIN_PASSWORD vượt quá giới hạn 72 bytes của bcrypt",
      );
    }

    const existing = await userRepo.findOne({
      where: [{ email }, { username }],
      withDeleted: true,
    });

    if (existing) {
      if (existing.deletedAt) {
        throw new Error(
          `Tài khoản admin (${email} / ${username}) đã bị soft-delete; không tự khôi phục`,
        );
      }
      console.log(`✅ Super admin already exists: ${existing.username}`);
      return;
    }

    const hashedPassword = await AuthUtils.hashPassword(password);
    const adminUser = userRepo.create({
      code: null,
      name,
      username,
      email,
      password: hashedPassword,
      roleId: systemRoleId,
      isActive: true,
      canLogin: true,
    });

    await userRepo.save(adminUser);
    console.log(`✅ Created super admin: ${username}`);
  }
}
