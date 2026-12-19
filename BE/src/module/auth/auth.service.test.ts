import "reflect-metadata";
import { describe, expect, it, jest } from "@jest/globals";
import { RoleTypeEnum } from "@/database/models/Role";
import { AuthUtils } from "@/shared/utils/auth.utils";
import { AuthRepository } from "./auth.repository";
import { AuthService } from "./auth.service";
import { RegisterSchema } from "./auth.validator";

jest.mock("@/shared/utils/repositoryFactory", () => ({ RepositoryFactory: {} }));
jest.mock("@/shared/base/BaseService", () => ({ BaseService: class {} }));

describe("registration role", () => {
  const data = { name: "User", username: "member", email: "member@example.com", password: "password123" };

  it("always assigns the server-selected USER role and hashes the password", async () => {
    const repository = {
      findByEmail: jest.fn<() => Promise<null>>().mockResolvedValue(null),
      findByUsername: jest.fn<() => Promise<null>>().mockResolvedValue(null),
      findDefaultUserRole: jest.fn<(code: string, type: RoleTypeEnum) => Promise<{ id: string }>>().mockResolvedValue({ id: "user-role" }),
      createRegisteredUser: jest.fn<(input: object) => Promise<object>>().mockResolvedValue({
        id: "new-user", name: data.name, username: data.username, email: data.email,
      }),
    };
    const hash = jest.spyOn(AuthUtils, "hashPassword").mockResolvedValueOnce("hashed");
    const service = new AuthService(repository as unknown as AuthRepository);
    const parsed = RegisterSchema.parse({ ...data, roleId: "attacker-role" });
    const result = await service.register(parsed);
    expect(repository.findDefaultUserRole).toHaveBeenCalledWith("USER", RoleTypeEnum.USER);
    expect(repository.createRegisteredUser).toHaveBeenCalledWith(expect.objectContaining({
      roleId: "user-role", password: "hashed",
    }));
    expect(result).not.toHaveProperty("password");
    hash.mockRestore();
  });

  it("does not create an account when the USER role is missing", async () => {
    const repository = {
      findByEmail: jest.fn<() => Promise<null>>().mockResolvedValue(null),
      findByUsername: jest.fn<() => Promise<null>>().mockResolvedValue(null),
      findDefaultUserRole: jest.fn<() => Promise<null>>().mockResolvedValue(null),
      createRegisteredUser: jest.fn(),
    };
    const service = new AuthService(repository as unknown as AuthRepository);
    await expect(service.register(data)).rejects.toMatchObject({ statusCode: 500 });
    expect(repository.createRegisteredUser).not.toHaveBeenCalled();
  });
});
