import { MigrationInterface, QueryRunner } from "typeorm";

export class AddRecipeIngredientOptional1798355000000 implements MigrationInterface {
  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      ALTER TABLE "recipe_ingredients"
      ADD COLUMN IF NOT EXISTS "isOptional" boolean NOT NULL DEFAULT false
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    const [{ hasOptional }]: { hasOptional: boolean }[] = await queryRunner.query(`
      SELECT EXISTS (SELECT 1 FROM "recipe_ingredients" WHERE "isOptional") AS "hasOptional"
    `);
    if (hasOptional) throw new Error("Cannot remove optional ingredient flags without losing data");
    await queryRunner.query(`ALTER TABLE "recipe_ingredients" DROP COLUMN "isOptional"`);
  }
}
