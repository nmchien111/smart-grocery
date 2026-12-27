import { EntityManager, IsNull } from "typeorm";
import { Role, RoleCodeEnum, RoleTypeEnum } from "@/database/models/Role";
import { InternalServerError } from "@/shared/types/errors";

export const householdRoleNames = {
  noHousehold: "Người không có gia đình",
  owner: "Người nội trợ",
  member: "Thành viên gia đình",
} as const;

export async function findHouseholdRole(
  manager: EntityManager,
  code: RoleCodeEnum,
): Promise<Role> {
  const roles = await manager.getRepository(Role).find({
    where: { code, type: RoleTypeEnum.USER, deletedAt: IsNull() },
    take: 2,
  });
  if (roles.length !== 1) {
    throw new InternalServerError(
      `Cần cấu hình duy nhất một vai trò người dùng với mã "${code}"`,
    );
  }
  return roles[0];
}

export async function ensureNoHouseholdRole(
  manager: EntityManager,
): Promise<void> {
  const repository = manager.getRepository(Role);
  const roles = await repository.find({
    where: { code: RoleCodeEnum.NO_HOUSEHOLD },
    withDeleted: true,
    take: 2,
  });

  if (
    roles.length > 1 ||
    (roles[0] && (roles[0].deletedAt || roles[0].type !== RoleTypeEnum.USER))
  ) {
    throw new InternalServerError(
      "Vai trò người không có gia đình không hợp lệ hoặc bị trùng",
    );
  }

  if (roles[0]) {
    const permissions = roles[0].permissions;
    const householdPermissions = permissions?.household ?? [];
    if (
      Object.keys(permissions ?? {}).some((key) => key !== "household") ||
      householdPermissions.length !== 2 ||
      !householdPermissions.includes("create") ||
      !householdPermissions.includes("read")
    ) {
      throw new InternalServerError(
        "Quyền của vai trò người không có gia đình không hợp lệ",
      );
    }
    return;
  }

  await repository.save(
    repository.create({
      name: householdRoleNames.noHousehold,
      type: RoleTypeEnum.USER,
      code: RoleCodeEnum.NO_HOUSEHOLD,
      permissions: { household: ["create", "read"] },
    }),
  );
}
