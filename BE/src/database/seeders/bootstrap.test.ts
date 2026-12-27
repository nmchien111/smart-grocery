import "reflect-metadata";
import { beforeEach, describe, expect, it, jest } from "@jest/globals";
import { EntityManager } from "typeorm";
import { Role, RoleTypeEnum } from "@/database/models/Role";
import { User } from "@/database/models/User";
import { AuthUtils } from "@/shared/utils/auth.utils";
import { bootstrap } from "./bootstrap";

describe("bootstrap", () => {
  const users = {
    findOne: jest.fn<() => Promise<object | null>>(),
    count: jest.fn<() => Promise<number>>(),
    create: jest.fn<(data: object) => object>((data) => data),
    save: jest.fn<(data: object) => Promise<object>>(async (data) => data),
  };
  const roles = {
    findOne: jest.fn<() => Promise<object | null>>(),
    find: jest.fn<() => Promise<object[]>>(),
    create: jest.fn<(data: object) => object>((data) => data),
    save: jest.fn<(data: object) => Promise<object>>(async (data) => data),
  };
  const manager = {
    query: jest.fn<() => Promise<void>>().mockResolvedValue(),
    getRepository: (entity: unknown) => {
      if (entity === User) return users;
      if (entity === Role) return roles;
      throw new Error("Unexpected repository");
    },
  } as unknown as EntityManager;

  beforeEach(() => {
    jest.clearAllMocks();
    users.findOne.mockResolvedValue(null);
    users.count.mockResolvedValue(0);
    roles.findOne.mockResolvedValue(null);
    roles.find.mockResolvedValue([]);
  });

  it("creates default roles and a role-free admin using a hashed password", async () => {
    const hash = jest.spyOn(AuthUtils, "hashPassword").mockResolvedValueOnce("hashed");
    await bootstrap(manager, "a-safe-password");
    expect(roles.create).toHaveBeenCalledWith(expect.objectContaining({ type: RoleTypeEnum.USER }));
    expect(roles.create).toHaveBeenCalledWith(expect.objectContaining({ type: RoleTypeEnum.SYSTEM }));
    expect(roles.create).toHaveBeenCalledWith(expect.objectContaining({
      name: "Người không có gia đình",
      permissions: { household: ["create", "read"] },
    }));
    expect(users.create).toHaveBeenCalledWith(expect.objectContaining({
      username: "admin", roleId: null, password: "hashed",
    }));
    hash.mockRestore();
  });

  it("refuses to create an admin when other users already exist", async () => {
    users.count.mockResolvedValue(1);
    await expect(bootstrap(manager, "a-safe-password")).rejects.toThrow("Users already exist");
    expect(users.save).not.toHaveBeenCalled();
    expect(roles.save).not.toHaveBeenCalled();
  });

  it("does not overwrite an existing admin or role", async () => {
    users.findOne.mockResolvedValue({ roleId: null, canLogin: true, isActive: true, deletedAt: null });
    roles.findOne
      .mockResolvedValueOnce({ type: RoleTypeEnum.USER, deletedAt: null })
      .mockResolvedValueOnce({ type: RoleTypeEnum.SYSTEM, deletedAt: null });
    roles.find.mockResolvedValue([{
      type: RoleTypeEnum.USER,
      deletedAt: null,
      permissions: { household: ["create", "read"] },
    }]);
    const hash = jest.spyOn(AuthUtils, "hashPassword");
    await bootstrap(manager, "a-safe-password");
    expect(users.save).not.toHaveBeenCalled();
    expect(roles.save).not.toHaveBeenCalled();
    expect(hash).not.toHaveBeenCalled();
    hash.mockRestore();
  });
});
