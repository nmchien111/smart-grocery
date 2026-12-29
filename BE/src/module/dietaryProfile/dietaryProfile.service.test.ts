import "reflect-metadata";
import { afterAll, beforeAll, describe, expect, it, jest } from "@jest/globals";
import { Request } from "express";
import { DataSource, EntitySchema, ObjectLiteral, SelectQueryBuilder } from "typeorm";
import { User } from "@/database/models/User";
import { UserDietaryProfile } from "@/database/models/UserDietaryProfile";
import { ActivityLevelEnum, DietTypeEnum, GenderEnum } from "@/shared/constants/enum";
import { DietaryOnboardingSchema } from "./dietaryProfile.validator";
import { DietaryProfileRepository } from "./dietaryProfile.repository";
import { DietaryProfileService } from "./dietaryProfile.service";

jest.mock("@/config/database", () => ({
  __esModule: true,
  DatabaseConfig: {},
  default: {},
}));
jest.mock("@/shared/utils/repositoryFactory", () => ({ RepositoryFactory: {} }));

describe("personal dietary profile persistence", () => {
  let source: DataSource;
  let service: DietaryProfileService;
  const request = (userId: string) => ({ user: { userId, username: userId } }) as Request;
  const input = {
    dietType: DietTypeEnum.VEGAN,
    allergies: ["lạc"],
    allergiesConfirmed: true,
    dislikedIngredients: ["hành"],
    calorieTarget: 1800,
  };

  beforeAll(async () => {
    const user = new EntitySchema<User>({
      name: "TestDietaryUser",
      target: User,
      columns: {
        id: { type: "varchar", primary: true },
        dob: { type: "datetime", nullable: true },
        gender: { type: "varchar", nullable: true },
        onboardingRequired: { type: "boolean", default: false },
      },
    });
    const profile = new EntitySchema<UserDietaryProfile>({
      name: "TestDietaryProfile",
      target: UserDietaryProfile,
      columns: {
        id: { type: "varchar", primary: true, generated: "uuid" },
        userId: { type: "varchar", nullable: true },
        householdId: { type: "varchar", nullable: true },
        dietType: { type: "varchar", default: DietTypeEnum.NORMAL },
        allergies: { type: "simple-json" },
        allergiesConfirmed: { type: "boolean", default: false },
        dislikedIngredients: { type: "simple-json", nullable: true },
        calorieTarget: { type: "integer", nullable: true },
        heightCm: { type: "float", nullable: true },
        weightKg: { type: "float", nullable: true },
        activityLevel: { type: "varchar", nullable: true },
        creatorId: { type: "varchar", nullable: true },
        updaterId: { type: "varchar", nullable: true },
        deletedAt: { type: "datetime", nullable: true, deleteDate: true },
      },
    });
    source = new DataSource({ type: "sqlite", database: ":memory:", synchronize: true, entities: [user, profile] });
    await source.initialize();
    await source.getRepository(User).insert([{ id: "user-a" }, { id: "user-b" }]);
    const repository = new DietaryProfileRepository();
    jest.spyOn(repository, "getRepository").mockReturnValue(source.getRepository(UserDietaryProfile));
    service = new DietaryProfileService(repository);
  });

  afterAll(async () => {
    if (source?.isInitialized) await source.destroy();
  });

  it("creates and updates only the authenticated user's personal profile", async () => {
    // SQLite does not implement PostgreSQL row locks.
    const lock = jest.spyOn(SelectQueryBuilder.prototype, "setLock")
      .mockImplementation(function (this: SelectQueryBuilder<ObjectLiteral>) { return this; });
    try {
      expect(await service.findMine(request("user-a"))).toBeNull();
      const saved = await service.saveMine(request("user-a"), input);
      const other = await service.saveMine(request("user-b"), { ...input, allergies: [] });
      const updated = await service.saveMine(request("user-a"), { ...input, allergiesConfirmed: false });
      expect(updated.id).toBe(saved.id);
      expect(updated.allergiesConfirmed).toBe(false);
      await service.saveMine(request("user-a"), { ...input, heightCm: 165.5, weightKg: 55.3 });
      await service.saveMine(request("user-a"), input);
      expect(await service.findMine(request("user-a"))).toMatchObject({ heightCm: 165.5, weightKg: 55.3 });
      await service.saveMine(request("user-a"), { ...input, heightCm: null, weightKg: null });
      expect(await service.findMine(request("user-a"))).toMatchObject({ heightCm: null, weightKg: null });
      expect((await service.findMine(request("user-b")))?.id).toBe(other.id);
      expect((await service.findMine(request("user-b")))?.allergies).toEqual([]);
      expect(await source.getRepository(UserDietaryProfile).count()).toBe(2);
    } finally {
      lock.mockRestore();
    }
  });

  it("completes onboarding once for a newly registered account", async () => {
    const lock = jest.spyOn(SelectQueryBuilder.prototype, "setLock")
      .mockImplementation(function (this: SelectQueryBuilder<ObjectLiteral>) { return this; });
    const payload = {
      dob: "1995-03-20",
      gender: GenderEnum.FEMALE,
      heightCm: 165,
      weightKg: 60,
      activityLevel: ActivityLevelEnum.LIGHT,
      allergies: [],
      allergiesConfirmed: true as const,
    };
    try {
      await source.getRepository(User).insert({ id: "user-new", onboardingRequired: true });
      await service.completeOnboarding(request("user-new"), payload);
      const user = await source.getRepository(User).findOneByOrFail({ id: "user-new" });
      expect(user.onboardingRequired).toBe(false);
      expect(user.dob?.toISOString()).toBe("1995-03-20T12:00:00.000Z");
      expect(await service.findMine(request("user-new"))).toMatchObject({
        heightCm: 165, activityLevel: ActivityLevelEnum.LIGHT, allergiesConfirmed: true,
      });
      await expect(service.completeOnboarding(request("user-new"), payload))
        .rejects.toMatchObject({ statusCode: 409 });
    } finally {
      lock.mockRestore();
    }
  });

  it("validates required onboarding information", () => {
    const valid = {
      dob: "1995-03-20", gender: "MALE", heightCm: 170, weightKg: 65,
      activityLevel: "ACTIVE", allergies: [], allergiesConfirmed: true,
    };
    expect(DietaryOnboardingSchema.safeParse(valid).success).toBe(true);
    for (const invalid of [{ dob: "2999-01-01" }, { heightCm: null }, { activityLevel: undefined }, { allergiesConfirmed: false }]) {
      expect(DietaryOnboardingSchema.safeParse({ ...valid, ...invalid }).success).toBe(false);
    }
  });

  it("refuses ambiguous legacy profiles instead of selecting one", async () => {
    const repo = source.getRepository(UserDietaryProfile);
    await repo.save(repo.create({ ...input, userId: "user-b", householdId: null }));
    await expect(service.findMine(request("user-b"))).rejects.toMatchObject({ statusCode: 409 });
  });
});
