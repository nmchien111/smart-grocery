import { MigrationInterface, QueryRunner } from "typeorm";

export class AddDietaryBodyMetrics1798356000000 implements MigrationInterface {
  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      ALTER TABLE "user_dietary_profiles"
      ADD COLUMN IF NOT EXISTS "heightCm" real,
      ADD COLUMN IF NOT EXISTS "weightKg" real
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    const [{ hasMetrics }]: { hasMetrics: boolean }[] = await queryRunner.query(`
      SELECT EXISTS (
        SELECT 1 FROM "user_dietary_profiles"
        WHERE "heightCm" IS NOT NULL OR "weightKg" IS NOT NULL
      ) AS "hasMetrics"
    `);
    if (hasMetrics) throw new Error("Cannot remove body metrics without losing data");
    await queryRunner.query(`
      ALTER TABLE "user_dietary_profiles" DROP COLUMN "heightCm", DROP COLUMN "weightKg"
    `);
  }
}
