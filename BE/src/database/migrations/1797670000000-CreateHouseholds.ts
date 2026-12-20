import { MigrationInterface, QueryRunner, Table } from "typeorm";

export class CreateHouseholds1797670000000 implements MigrationInterface {
  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.createTable(
      new Table({
        name: "households",
        columns: [
          { name: "id", type: "uuid", isPrimary: true, isGenerated: true, generationStrategy: "uuid" },
          { name: "tempId", type: "uuid", isNullable: true },
          { name: "note", type: "text", isNullable: true },
          { name: "creatorId", type: "uuid", isNullable: true },
          { name: "creatorSnapshot", type: "uuid", isNullable: true },
          { name: "updaterId", type: "uuid", isNullable: true },
          { name: "updaterSnapshot", type: "uuid", isNullable: true },
          { name: "createdAt", type: "timestamp", default: "now()" },
          { name: "updatedAt", type: "timestamp", isNullable: true, default: "now()" },
          { name: "deletedAt", type: "timestamp", isNullable: true },
          { name: "isDefault", type: "boolean", default: false },
          { name: "name", type: "varchar", length: "255" },
          { name: "createdById", type: "uuid" },
        ],
        foreignKeys: [
          {
            columnNames: ["createdById"],
            referencedTableName: "users",
            referencedColumnNames: ["id"],
            onDelete: "RESTRICT",
          },
        ],
      }),
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.dropTable("households");
  }
}
