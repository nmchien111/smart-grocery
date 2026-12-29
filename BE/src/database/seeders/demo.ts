import "reflect-metadata";
import { EntityManager } from "typeorm";
import DatabaseConfig from "@/config/database";
import { Household } from "@/database/models/Household";
import { HouseholdMember } from "@/database/models/HouseholdMember";
import { PermissionStructure, Role, RoleCodeEnum, RoleTypeEnum } from "@/database/models/Role";
import { User } from "@/database/models/User";
import { ensureNoHouseholdRole, findHouseholdRole, householdRoleNames } from "@/module/permission/householdRoles";
import { HouseholdMemberRoleEnum } from "@/shared/constants/enum";
import { AuthUtils } from "@/shared/utils/auth.utils";
import { bootstrap } from "./bootstrap";

const DEMO_PASSWORD = "SmartGrocery@123";

const householdRoles: Array<{ code: RoleCodeEnum; name: string; permissions: PermissionStructure }> = [
  {
    code: RoleCodeEnum.OWNER,
    name: householdRoleNames.owner,
    permissions: {
      ai: ["read"],
      recipe: ["create", "read"],
      report: ["read"],
      mealPlan: ["create", "read", "update", "delete"],
      fridgeItem: ["create", "read", "update", "delete"],
      ingredient: ["read"],
      shoppingList: ["create", "read", "update", "delete"],
      inventoryReport: ["read"],
      inventoryTransaction: ["create", "read", "update", "delete"],
    },
  },
  {
    code: RoleCodeEnum.MEMBER,
    name: householdRoleNames.member,
    permissions: {
      recipe: ["create", "read", "update"],
      report: ["read"],
      mealPlan: ["read"],
      fridgeItem: ["create", "read", "update"],
      ingredient: ["read"],
      shoppingList: ["create", "read", "update"],
      inventoryReport: ["read"],
      inventoryTransaction: ["create", "read", "update", "delete"],
    },
  },
];

const demoUsers = [
  { username: "demo.owner", name: "Demo Chủ hộ", role: HouseholdMemberRoleEnum.OWNER, code: RoleCodeEnum.OWNER },
  { username: "demo.member", name: "Demo Thành viên", role: HouseholdMemberRoleEnum.MEMBER, code: RoleCodeEnum.MEMBER },
];

// Only creates what is missing; existing roles, accounts and memberships are left untouched.
async function seedHouseholdRoles(manager: EntityManager): Promise<void> {
  await ensureNoHouseholdRole(manager);
  const roles = manager.getRepository(Role);
  for (const definition of householdRoles) {
    if (!await roles.findOne({ where: { code: definition.code }, withDeleted: true })) {
      await roles.save(roles.create({ ...definition, type: RoleTypeEnum.USER }));
    }
  }
}

async function seedDemo(manager: EntityManager): Promise<void> {
  await seedHouseholdRoles(manager);
  await bootstrap(manager, DEMO_PASSWORD);

  const users = manager.getRepository(User);
  const created: Array<{ user: User; role: HouseholdMemberRoleEnum }> = [];
  for (const { username, name, role, code } of demoUsers) {
    if (await users.findOne({ where: { username }, withDeleted: true })) continue;
    const user = await users.save(users.create({
      username,
      name,
      email: `${username}@example.com`,
      password: await AuthUtils.hashPassword(DEMO_PASSWORD),
      roleId: (await findHouseholdRole(manager, code)).id,
      canLogin: true,
      isActive: true,
    }));
    created.push({ user, role });
  }

  // A household is created only together with both demo accounts, so it always has an owner.
  if (created.length !== demoUsers.length) return;
  const households = manager.getRepository(Household);
  const ownerId = created[0].user.id;
  const household = await households.save(households.create({
    name: "Gia đình Demo",
    createdById: ownerId,
    lastOwnerId: ownerId,
  }));
  const members = manager.getRepository(HouseholdMember);
  await members.save(created.map(({ user, role }) =>
    members.create({ householdId: household.id, userId: user.id, role }),
  ));
}

async function main(): Promise<void> {
  const rolesOnly = process.argv.includes("--roles-only");
  if (!rolesOnly && process.env.NODE_ENV === "production") {
    throw new Error("Demo accounts must not be created in production");
  }
  DatabaseConfig.setOptions({ synchronize: false, migrationsRun: false });
  await DatabaseConfig.initialize();
  try {
    await DatabaseConfig.transaction(rolesOnly ? seedHouseholdRoles : seedDemo);
    console.log(`${rolesOnly ? "Household roles" : "Demo data"} ready. Existing accounts and roles were not changed.`);
  } finally {
    await DatabaseConfig.destroy();
  }
}

main().catch((error: unknown) => {
  console.error("Demo seeding failed:", error instanceof Error ? error.message : "unknown error");
  process.exitCode = 1;
});
