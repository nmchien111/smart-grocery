import { MigrationInterface, QueryRunner, TableForeignKey } from "typeorm";

export class RecipeIngredientAttributeUnit1798353000000 implements MigrationInterface {
  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`LOCK TABLE "recipe_ingredients", "units", "attributes" IN SHARE ROW EXCLUSIVE MODE`);
    const [{ invalid }]: { invalid: boolean }[] = await queryRunner.query(`
      SELECT EXISTS (
        SELECT 1 FROM "recipe_ingredients" ri
        LEFT JOIN "units" u ON u.id = ri."unitId"
        LEFT JOIN "attributes" a ON a.id = u."unitId"
        WHERE ri."unitId" IS NOT NULL AND (
          u.id IS NULL OR u."unitId" IS NULL OR a.id IS NULL OR a.type <> 'unit'
          OR (u."ingredientId" IS NOT NULL AND u."ingredientId" <> ri."ingredientId")
        )
      ) AS invalid
    `);
    if (invalid) throw new Error("Cannot map recipe ingredient units; reconcile existing data first");
    const oldKey = await this.unitForeignKey(queryRunner, "units");
    await queryRunner.dropForeignKey("recipe_ingredients", oldKey);
    await queryRunner.query(`
      UPDATE "recipe_ingredients" ri SET "unitId" = u."unitId"
      FROM "units" u WHERE ri."unitId" = u.id
    `);
    await queryRunner.createForeignKey("recipe_ingredients", new TableForeignKey({
      name: oldKey.name,
      columnNames: ["unitId"],
      referencedTableName: "attributes",
      referencedColumnNames: ["id"],
      onDelete: "RESTRICT",
    }));
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`LOCK TABLE "recipe_ingredients", "units", "attributes" IN SHARE ROW EXCLUSIVE MODE`);
    const [{ invalid }]: { invalid: boolean }[] = await queryRunner.query(`
      SELECT EXISTS (
        SELECT 1 FROM "recipe_ingredients" ri
        WHERE ri."unitId" IS NOT NULL AND (
          SELECT count(*) FROM "units" u
          WHERE u."unitId" = ri."unitId"
            AND (u."ingredientId" = ri."ingredientId" OR u."ingredientId" IS NULL)
        ) <> 1
      ) AS invalid
    `);
    if (invalid) throw new Error("Cannot revert recipe units without losing or guessing data");
    const oldKey = await this.unitForeignKey(queryRunner, "attributes");
    await queryRunner.dropForeignKey("recipe_ingredients", oldKey);
    await queryRunner.query(`
      UPDATE "recipe_ingredients" ri SET "unitId" = u.id
      FROM "units" u WHERE ri."unitId" = u."unitId"
        AND (u."ingredientId" = ri."ingredientId" OR u."ingredientId" IS NULL)
    `);
    await queryRunner.createForeignKey("recipe_ingredients", new TableForeignKey({
      name: oldKey.name,
      columnNames: ["unitId"],
      referencedTableName: "units",
      referencedColumnNames: ["id"],
      onDelete: "SET NULL",
    }));
  }

  private async unitForeignKey(queryRunner: QueryRunner, target: string): Promise<TableForeignKey> {
    const table = await queryRunner.getTable("recipe_ingredients");
    const keys = table?.foreignKeys.filter((key) =>
      key.columnNames.length === 1 && key.columnNames[0] === "unitId" &&
      key.referencedTableName === target && key.referencedColumnNames[0] === "id",
    );
    if (!keys || keys.length !== 1) throw new Error(`Expected recipe ingredient unit foreign key to ${target}`);
    return keys[0];
  }
}
