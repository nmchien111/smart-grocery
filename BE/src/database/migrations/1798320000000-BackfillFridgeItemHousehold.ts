import { MigrationInterface, QueryRunner, TableColumn, TableForeignKey } from "typeorm";

export class BackfillFridgeItemHousehold1798320000000 implements MigrationInterface {
  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      LOCK TABLE "fridge_items", "shopping_list_items", "shopping_lists", "households"
      IN SHARE ROW EXCLUSIVE MODE
    `);

    if (!(await queryRunner.hasColumn("fridge_items", "householdId"))) {
      await queryRunner.addColumn("fridge_items", new TableColumn({
        name: "householdId", type: "uuid", isNullable: true,
      }));
    }

    const [{ unresolved }] = await queryRunner.query(`
      SELECT COUNT(*)::int AS "unresolved"
      FROM "fridge_items" fridge
      LEFT JOIN "shopping_list_items" item ON item.id = fridge."shoppingListItemId"
      LEFT JOIN "shopping_lists" list ON list.id = item."shoppingListId"
      LEFT JOIN "households" household ON household.id = list."householdId"
      WHERE household.id IS NULL
         OR (fridge."householdId" IS NOT NULL AND fridge."householdId" <> list."householdId")
    `);
    if (unresolved > 0) {
      throw new Error(`Cannot backfill fridge household: ${unresolved} rows have missing or conflicting ownership`);
    }

    await queryRunner.query(`
      UPDATE "fridge_items" fridge
      SET "householdId" = list."householdId"
      FROM "shopping_list_items" item
      JOIN "shopping_lists" list ON list.id = item."shoppingListId"
      WHERE fridge."shoppingListItemId" = item.id AND fridge."householdId" IS NULL
    `);

    const table = await queryRunner.getTable("fridge_items");
    if (!table) throw new Error("Table fridge_items not found");
    const keys = table.foreignKeys.filter((key) => key.columnNames.includes("householdId"));
    if (keys.length > 1 || keys.some((key) =>
      key.columnNames.length !== 1 || key.referencedTableName !== "households" ||
      key.referencedColumnNames.length !== 1 || key.referencedColumnNames[0] !== "id",
    )) {
      throw new Error("Unexpected fridge_items householdId foreign key");
    }
    if (keys[0] && keys[0].onDelete !== "RESTRICT") {
      await queryRunner.dropForeignKey("fridge_items", keys[0]);
    }
    if (!keys[0] || keys[0].onDelete !== "RESTRICT") {
      await queryRunner.createForeignKey("fridge_items", new TableForeignKey({
        columnNames: ["householdId"],
        referencedTableName: "households",
        referencedColumnNames: ["id"],
        onDelete: "RESTRICT",
      }));
    }
    await queryRunner.query(`ALTER TABLE "fridge_items" ALTER COLUMN "householdId" SET NOT NULL`);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`ALTER TABLE "fridge_items" ALTER COLUMN "householdId" DROP NOT NULL`);
  }
}
