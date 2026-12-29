import "reflect-metadata";
import { afterAll, beforeAll, describe, expect, it, jest } from "@jest/globals";
import { DataSource, EntitySchema } from "typeorm";
import { User } from "@/database/models/User";
import { AuthRepository } from "./auth.repository";
import { AuthService } from "./auth.service";
import { UpdateAuthSchema } from "./auth.validator";

jest.mock("@/config/database", () => ({
  __esModule: true,
  DatabaseConfig: {},
  default: {},
}));
jest.mock("@/shared/utils/repositoryFactory", () => ({ RepositoryFactory: {} }));

describe("personal account updates", () => {
  let source: DataSource;
  const service = new AuthService(new AuthRepository());

  beforeAll(async () => {
    const user = new EntitySchema<User>({
      name: "TestAccount",
      target: User,
      columns: {
        id: { type: "varchar", primary: true },
        email: { type: "varchar", nullable: true },
        phone: { type: "varchar", nullable: true },
        username: { type: "varchar", nullable: true },
      },
    });
    source = new DataSource({ type: "sqlite", database: ":memory:", synchronize: true, entities: [user] });
    await source.initialize();
    await source.getRepository(User).insert([
      { id: "a", email: "first@example.test", phone: "111" },
      { id: "b", email: "second@example.test", phone: "222" },
      { id: "c", email: null, username: null, phone: "333" },
    ]);
  });

  afterAll(async () => {
    if (source?.isInitialized) await source.destroy();
  });

  it("normalizes valid fields and rejects an empty name", () => {
    expect(UpdateAuthSchema.parse({ name: "  An  ", email: " AN@example.test ", phone: "1 2-3" }))
      .toMatchObject({ name: "An", email: "an@example.test", phone: "123" });
    expect(UpdateAuthSchema.safeParse({ name: " " }).success).toBe(false);
  });

  it("rejects another user's email or phone but permits unchanged values", async () => {
    await expect(service.validateBeforeUpdate("a", { email: "SECOND@example.test" }, source.manager))
      .rejects.toMatchObject({ statusCode: 409 });
    await expect(service.validateBeforeUpdate("a", { phone: "222" }, source.manager))
      .rejects.toMatchObject({ statusCode: 409 });
    await expect(service.validateBeforeUpdate("a", { email: "first@example.test", phone: "111" }, source.manager))
      .resolves.toBeUndefined();
  });

  it("does not allow clearing the only login identifier", async () => {
    await expect(service.validateBeforeUpdate("c", { phone: null }, source.manager))
      .rejects.toMatchObject({ statusCode: 400 });
    await expect(service.validateBeforeUpdate("c", { phone: null, email: "new@example.test" }, source.manager))
      .resolves.toBeUndefined();
  });
});
