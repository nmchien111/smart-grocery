import { MigrationInterface, QueryRunner, TableForeignKey } from "typeorm";

export class IngredientUnitConversions1798220000000 implements MigrationInterface {
  public async up(queryRunner: QueryRunner): Promise<void> {
    await this.changeUnitForeignKey(queryRunner, "RESTRICT");
    await queryRunner.query(`
      ALTER TABLE "units"
      ALTER COLUMN "conversionRate" TYPE numeric(18,6)
    `);
    await queryRunner.query(`
      ALTER TABLE "units" ADD CONSTRAINT "chk_units_ingredient_conversion_rate"
      CHECK ("ingredientId" IS NULL OR ("conversionRate" > 0 AND "conversionRate" <> 'NaN'::numeric))
    `);
    await queryRunner.query(`
      CREATE UNIQUE INDEX "uq_units_active_ingredient_unit"
      ON "units" ("ingredientId", "unitId")
      WHERE "ingredientId" IS NOT NULL AND "unitId" IS NOT NULL AND "deletedAt" IS NULL
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    const [{ hasFraction }] = await queryRunner.query(`
      SELECT EXISTS (
        SELECT 1 FROM "units" WHERE "conversionRate" <> trunc("conversionRate")
          OR "conversionRate" > 2147483647 OR "conversionRate" < -2147483648
      ) AS "hasFraction"
    `);
    if (hasFraction) {
      throw new Error("Cannot revert conversion rates without losing data");
    }
    await queryRunner.query(`DROP INDEX "uq_units_active_ingredient_unit"`);
    await queryRunner.query(`ALTER TABLE "units" DROP CONSTRAINT "chk_units_ingredient_conversion_rate"`);
    await queryRunner.query(`ALTER TABLE "units" ALTER COLUMN "conversionRate" TYPE integer`);
    await this.changeUnitForeignKey(queryRunner, "SET NULL");
  }

  private async changeUnitForeignKey(queryRunner: QueryRunner, onDelete: "RESTRICT" | "SET NULL"): Promise<void> {
    const table = await queryRunner.getTable("units");
    const foreignKeys = table?.foreignKeys.filter((key) =>
      key.columnNames.length === 1 && key.columnNames[0] === "unitId" &&
      key.referencedTableName === "attributes" && key.referencedColumnNames[0] === "id",
    );
    if (!foreignKeys || foreignKeys.length !== 1) {
      throw new Error("Expected exactly one units.unitId foreign key to attributes.id");
    }
    const key = foreignKeys[0];
    await queryRunner.dropForeignKey("units", key);
    await queryRunner.createForeignKey("units", new TableForeignKey({
      name: key.name,
      columnNames: key.columnNames,
      referencedTableName: key.referencedTableName,
      referencedColumnNames: key.referencedColumnNames,
      onUpdate: key.onUpdate,
      onDelete,
    }));
  }
}
