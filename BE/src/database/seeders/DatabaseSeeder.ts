import { DatabaseConfig } from "@/config/database";
import { AuthUtils } from "@/shared/utils/auth.utils";
import { User } from "../models/User";
import { AttributeTypeEnum } from "@/shared/constants/enum";
import {
  PermissionStructure,
  Role,
  RoleTypeEnum,
} from "../models/Role";
import { createFullPermissions } from "@/shared/middleware/permission.middleware";

export class DatabaseSeeder {
  static async run(): Promise<void> {
    console.log("🌱 Starting database seeding...");

    try {
      // Initialize database connection
      await DatabaseConfig.initialize();
      const adminRepository = DatabaseConfig.getRepository(User);
      const roleRepo = DatabaseConfig.getRepository(Role);

      const existingAdmins = await adminRepository.find();
      if (existingAdmins.length > 0) {
        await adminRepository.remove(existingAdmins);
      }
      console.log("✅ Cleared existing data");
      // Create users
      const hashedPassword = await AuthUtils.hashPassword("123456");
      const admins = await adminRepository.save([
        {
          username: "admin",
          password: hashedPassword,
          name: "Admin",
          isDefault: true,
        },
      ]);
      console.log("✅ Created users: ", admins);
      console.log("\n🔐 Default login credentials:");
      console.log("   📧 Username: admin");
      console.log("   🔑 Password: 123456");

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

      for (const role of defaultRoles) {
        const existing = await roleRepo.findOne({
          where: { type: role.type },
        });
        if (!existing) {
          await roleRepo.save(roleRepo.create(role));
        }
      }
    } catch (error) {
      console.error("❌ Database seeding failed:", error);
      throw error;
    } finally {
      // Close database connection
      await DatabaseConfig.destroy();
    }
  }
}