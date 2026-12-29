import "reflect-metadata";
import { afterAll, beforeAll, describe, expect, it } from "@jest/globals";
import { DataSource, EntitySchema } from "typeorm";
import { HouseholdMember } from "@/database/models/HouseholdMember";
import { UserDietaryProfile } from "@/database/models/UserDietaryProfile";
import { DietTypeEnum } from "@/shared/constants/enum";
import { getDietaryConstraints } from "./mealPlanAi.context";

describe("Gemini consent isolation", () => {
  let source: DataSource;
  const selection = { includeOwnDietaryProfile: false, consentedMemberIds: ["member"] };

  beforeAll(async () => {
    const member = new EntitySchema<HouseholdMember>({
      name: "GeminiMember", target: HouseholdMember,
      columns: {
        id: { type: "varchar", primary: true },
        householdId: { type: "varchar" },
        userId: { type: "varchar" },
        leftAt: { type: "datetime", nullable: true },
        deletedAt: { type: "datetime", nullable: true, deleteDate: true },
        aiDietaryConsent: { type: "boolean", default: false },
        geminiDietaryConsent: { type: "boolean", default: false },
      },
    });
    const profile = new EntitySchema<UserDietaryProfile>({
      name: "GeminiProfile", target: UserDietaryProfile,
      columns: {
        id: { type: "varchar", primary: true },
        userId: { type: "varchar" },
        householdId: { type: "varchar", nullable: true },
        dietType: { type: "varchar" },
        allergies: { type: "simple-json" },
        allergiesConfirmed: { type: "boolean" },
        dislikedIngredients: { type: "simple-json" },
        deletedAt: { type: "datetime", nullable: true, deleteDate: true },
      },
    });
    source = new DataSource({ type: "sqlite", database: ":memory:", synchronize: true, entities: [member, profile] });
    await source.initialize();
    await source.getRepository(HouseholdMember).insert({
      id: "member", householdId: "home", userId: "other", aiDietaryConsent: true, geminiDietaryConsent: false,
    });
    await source.getRepository(UserDietaryProfile).insert({
      id: "profile", userId: "other", householdId: null, dietType: DietTypeEnum.NORMAL,
      allergies: ["lạc"], allergiesConfirmed: true, dislikedIngredients: [],
    });
  });

  afterAll(async () => {
    if (source?.isInitialized) await source.destroy();
  });

  it("requires independent consent in the same household and honors withdrawal", async () => {
    await expect(getDietaryConstraints(source.manager, "caller", "home", selection)).rejects.toThrow("hồ sơ");
    await source.getRepository(HouseholdMember).update("member", { geminiDietaryConsent: true });
    await expect(getDietaryConstraints(source.manager, "caller", "home", selection)).resolves.toMatchObject({ exclusions: ["lạc"] });
    await expect(getDietaryConstraints(source.manager, "caller", "other-home", selection)).rejects.toThrow("hồ sơ");
    await source.getRepository(HouseholdMember).update("member", { geminiDietaryConsent: false });
    await expect(getDietaryConstraints(source.manager, "caller", "home", selection)).rejects.toThrow("hồ sơ");
  });
});
