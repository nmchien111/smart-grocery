import { MigrationInterface, QueryRunner, Table, TableColumn, TableIndex } from "typeorm";

export class PersonalDietaryProfiles1798349000000 implements MigrationInterface {
  public async up(queryRunner: QueryRunner): Promise<void> {
    const tableName = "user_dietary_profiles";
    const existing = await queryRunner.getTable(tableName);
    if (existing?.findColumnByName("allergiesConfirmed") ||
        existing?.indices.some((index) => index.name === "uq_user_dietary_profiles_personal")) {
      throw new Error("Schema hồ sơ ăn uống đã thay đổi; cần đối soát trước khi migration.");
    }

    if (!existing) {
      await queryRunner.createTable(new Table({
        name: tableName,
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
          { name: "userId", type: "uuid", isNullable: true },
          { name: "householdId", type: "uuid", isNullable: true },
          {
            name: "dietType",
            type: "enum",
            enumName: "user_dietary_profiles_diettype_enum",
            enum: ["NORMAL", "VEGETARIAN", "VEGAN", "LOW_CARB", "KETO", "HIGH_PROTEIN"],
            default: "'NORMAL'",
          },
          { name: "allergies", type: "jsonb", default: "'[]'::jsonb" },
          { name: "dislikedIngredients", type: "jsonb", default: "'[]'::jsonb" },
          { name: "calorieTarget", type: "integer", isNullable: true },
        ],
        foreignKeys: [
          { columnNames: ["userId"], referencedTableName: "users", referencedColumnNames: ["id"], onDelete: "CASCADE" },
          { columnNames: ["householdId"], referencedTableName: "households", referencedColumnNames: ["id"], onDelete: "CASCADE" },
        ],
      }));
    }

    await queryRunner.addColumn(tableName, new TableColumn({
      name: "allergiesConfirmed",
      type: "boolean",
      default: false,
    }));
    await queryRunner.createIndex(tableName, new TableIndex({
      name: "uq_user_dietary_profiles_personal",
      columnNames: ["userId"],
      isUnique: true,
      where: `"userId" IS NOT NULL AND "householdId" IS NULL AND "deletedAt" IS NULL`,
    }));
  }

  public async down(): Promise<void> {
    throw new Error("Không tự xóa hồ sơ ăn uống; cần kế hoạch rollback dữ liệu được phê duyệt.");
  }
}
