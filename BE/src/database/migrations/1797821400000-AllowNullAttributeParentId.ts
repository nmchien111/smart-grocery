import { MigrationInterface, QueryRunner } from "typeorm";

export class AllowNullAttributeParentId1797821400000 implements MigrationInterface {
  name = "AllowNullAttributeParentId1797821400000";

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      'ALTER TABLE "attributes" ALTER COLUMN "parentId" DROP NOT NULL',
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    const [rootAttribute] = await queryRunner.query(
      'SELECT 1 FROM "attributes" WHERE "parentId" IS NULL LIMIT 1',
    );
    if (rootAttribute) {
      throw new Error(
        "Cannot restore the attributes.parentId NOT NULL constraint while root attributes exist",
      );
    }

    await queryRunner.query(
      'ALTER TABLE "attributes" ALTER COLUMN "parentId" SET NOT NULL',
    );
  }
}
