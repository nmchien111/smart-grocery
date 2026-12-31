import "reflect-metadata";
import { EntityManager } from "typeorm";
import DatabaseConfig from "@/config/database";
import { PermissionStructure, Role, RoleTypeEnum } from "@/database/models/Role";
import { User } from "@/database/models/User";
import { AuthUtils } from "@/shared/utils/auth.utils";
import { ensureNoHouseholdRole } from "@/module/permission/householdRoles";

export async function bootstrap(manager: EntityManager, password: string): Promise<void> {
  if (!password.trim() || password.length < 12 || Buffer.byteLength(password, "utf8") > 72) {
    throw new Error("BOOTSTRAP_ADMIN_PASSWORD must be at least 12 characters and at most 72 UTF-8 bytes");
  }

  await manager.query("SELECT pg_advisory_xact_lock(1797700001)");
  const users = manager.getRepository(User);
  const roles = manager.getRepository(Role);
  const admin = await users.findOne({ where: { username: "admin" }, withDeleted: true });

  if (admin && (admin.deletedAt || admin.roleId || !admin.canLogin || !admin.isActive)) {
    throw new Error("Existing admin is not an active role-free account; review it manually");
  }
  if (!admin && await users.count({ withDeleted: true }) > 0) {
    throw new Error("Users already exist without an admin account; review them manually");
  }

  const defaultRoles: Array<{ type: RoleTypeEnum; name: string; permissions: PermissionStructure }> = [
    { type: RoleTypeEnum.USER, name: "Người dùng", permissions: { household: ["create", "read", "update"] } },
    { type: RoleTypeEnum.SYSTEM, name: "Quản trị hệ thống", permissions: {} },
  ];
  for (const { type, name, permissions } of defaultRoles) {
    const existing = await roles.findOne({ where: { type }, withDeleted: true });
    if (existing && (existing.deletedAt || existing.type !== type)) {
      throw new Error(`Existing ${type} role is deleted or has an unexpected type`);
    }
    await ensureNoHouseholdRole(manager);
    if (!existing) {
      await roles.save(roles.create({ type, name, permissions }));
    }
  }

  if (!admin) {
    const hashedPassword = await AuthUtils.hashPassword(password);
    await users.save(users.create({
      username: "admin",
      name: "Quản trị viên",
      password: hashedPassword,
      roleId: null,
      canLogin: true,
      isActive: true,
      isDefault: true,
    }));
  }
}

async function main(): Promise<void> {
  const password = process.env.BOOTSTRAP_ADMIN_PASSWORD;
  if (!password) throw new Error("Set BOOTSTRAP_ADMIN_PASSWORD before running bootstrap");
  for (const key of ["DB_HOST", "DB_PORT", "DB_USERNAME", "DB_DATABASE"]) {
    if (!process.env[key]) throw new Error(`Set ${key} explicitly before running bootstrap`);
  }

  DatabaseConfig.setOptions({ synchronize: false, migrationsRun: false });
  await DatabaseConfig.initialize();
  try {
    await DatabaseConfig.transaction((manager) => bootstrap(manager, password));
    console.log("Bootstrap completed. Existing accounts and roles were not changed.");
  } finally {
    await DatabaseConfig.destroy();
  }
}

if (require.main === module) {
  main().catch((error: unknown) => {
    console.error("Bootstrap failed:", error instanceof Error ? error.message : "unknown error");
    process.exitCode = 1;
  });
}
