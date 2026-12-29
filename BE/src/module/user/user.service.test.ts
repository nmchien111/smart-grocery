import "reflect-metadata";
import { describe, expect, it, jest } from "@jest/globals";
import { Request } from "express";
import { RoleTypeEnum } from "@/database/models/Role";
import { UserRepository } from "./user.repository";
import { UserService } from "./user.service";
import { CreateUserSchema, UpdateUserSchema } from "./user.validator";

jest.mock("@/shared/utils/repositoryFactory", () => ({ RepositoryFactory: {} }));
jest.mock("@/shared/base/BaseService", () => ({ BaseService: class {} }));

describe("household in the user list", () => {
  it("attaches the active household and null for users without one", async () => {
    const findActiveMemberships = jest.fn<(ids: string[]) => Promise<unknown[]>>().mockResolvedValue([
      { userId: "a", household: { id: "h", name: "Nhà A" } },
    ]);
    const service = new UserService({ findActiveMemberships } as unknown as UserRepository);
    const users = [{ id: "a" }, { id: "b" }];

    await (service as unknown as { attachMoreDataToEntities(list: unknown[]): Promise<void> })
      .attachMoreDataToEntities(users);

    expect(findActiveMemberships).toHaveBeenCalledWith(["a", "b"]);
    expect(users).toEqual([
      { id: "a", household: { id: "h", name: "Nhà A" } },
      { id: "b", household: null },
    ]);
  });
});

describe("assigning system roles", () => {
  const service = new UserService({} as UserRepository);
  const actor = (type: RoleTypeEnum) => ({
    user: { userId: "actor", username: "staff", role: { type } },
  }) as unknown as Request;

  it("allows SYSTEM to assign roles and rejects an ordinary USER", async () => {
    await expect(service.validateBeforeCreate({ roleId: "role" }, undefined, actor(RoleTypeEnum.SYSTEM))).resolves.toBeUndefined();
    await expect(service.validateBeforeCreate({ roleId: "role" }, undefined, actor(RoleTypeEnum.USER))).rejects.toMatchObject({ statusCode: 403 });
  });

  it("rejects reserved admin usernames on both create and update", () => {
    expect(CreateUserSchema.safeParse({ code: "X", name: "User", canLogin: false, username: "admin" }).success).toBe(false);
    expect(UpdateUserSchema.safeParse({ username: "admin" }).success).toBe(false);
  });
});
