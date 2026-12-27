import { describe, expect, it, jest } from "@jest/globals";
import { EntityManager } from "typeorm";
import { Role, RoleCodeEnum, RoleTypeEnum } from "@/database/models/Role";
import {
  ensureNoHouseholdRole,
  findHouseholdRole,
  householdRoleNames,
} from "./householdRoles";

describe("household roles", () => {
  const roles = {
    find: jest.fn<() => Promise<object[]>>(),
    create: jest.fn<(value: object) => object>((value) => value),
    save: jest.fn<(value: object) => Promise<object>>(async (value) => value),
  };
  const manager = {
    getRepository: (entity: unknown) => {
      if (entity === Role) return roles;
      throw new Error("Unexpected repository");
    },
  } as unknown as EntityManager;

  it("rejects missing or ambiguous configured roles", async () => {
    roles.find
      .mockResolvedValueOnce([])
      .mockResolvedValueOnce([{ id: "1" }, { id: "2" }]);
    await expect(
      findHouseholdRole(manager, RoleCodeEnum.OWNER),
    ).rejects.toMatchObject({ statusCode: 500 });
    await expect(
      findHouseholdRole(manager, RoleCodeEnum.OWNER),
    ).rejects.toMatchObject({ statusCode: 500 });
  });

  it("does not overwrite an existing default role with unexpected permissions", async () => {
    roles.find.mockResolvedValueOnce([
      {
        type: RoleTypeEnum.USER,
        deletedAt: null,
        permissions: { household: ["create", "read"], ingredient: ["create"] },
      },
    ]);
    await expect(ensureNoHouseholdRole(manager)).rejects.toMatchObject({
      statusCode: 500,
    });
    expect(roles.save).not.toHaveBeenCalled();
  });
});
