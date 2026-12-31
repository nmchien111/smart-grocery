import { MigrationInterface, QueryRunner } from "typeorm";

export class AddOnboardingFields1798357000000 implements MigrationInterface {
  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      ALTER TABLE "users"
      ADD COLUMN IF NOT EXISTS "onboardingRequired" boolean NOT NULL DEFAULT false
    `);
    await queryRunner.query(`
      ALTER TABLE "user_dietary_profiles"
      ADD COLUMN IF NOT EXISTS "activityLevel" character varying(20)
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    const [{ hasData }]: { hasData: boolean }[] = await queryRunner.query(`
      SELECT EXISTS (SELECT 1 FROM "users" WHERE "onboardingRequired")
        OR EXISTS (SELECT 1 FROM "user_dietary_profiles" WHERE "activityLevel" IS NOT NULL) AS "hasData"
    `);
    if (hasData) throw new Error("Cannot remove onboarding fields without losing data");
    await queryRunner.query(`ALTER TABLE "users" DROP COLUMN "onboardingRequired"`);
    await queryRunner.query(`ALTER TABLE "user_dietary_profiles" DROP COLUMN "activityLevel"`);
  }
}
