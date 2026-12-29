import { MigrationInterface, QueryRunner, Table } from "typeorm";

const commonColumns = () => [
  { name: "id", type: "uuid", isPrimary: true, isGenerated: true, generationStrategy: "uuid" as const },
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
];

export class CreateWeeklyMealPlans1798351000000 implements MigrationInterface {
  public async up(queryRunner: QueryRunner): Promise<void> {
    if (await queryRunner.hasTable("meal_plans") || await queryRunner.hasTable("meal_plan_items")) {
      throw new Error("Bảng thực đơn đã tồn tại; cần đối soát schema và dữ liệu trước khi migration.");
    }

    await queryRunner.createTable(new Table({
      name: "meal_plans",
      columns: [
        ...commonColumns(),
        { name: "name", type: "varchar", length: "200" },
        { name: "householdId", type: "uuid" },
        { name: "startDate", type: "date" },
        { name: "endDate", type: "date" },
      ],
      foreignKeys: [
        { columnNames: ["householdId"], referencedTableName: "households", referencedColumnNames: ["id"], onDelete: "RESTRICT" },
      ],
      checks: [
        { name: "chk_meal_plan_week", expression: `EXTRACT(ISODOW FROM "startDate") = 1 AND "endDate" = "startDate" + 6` },
      ],
      indices: [
        { name: "uq_meal_plans_household_week", columnNames: ["householdId", "startDate"], isUnique: true, where: `"deletedAt" IS NULL` },
      ],
    }));

    await queryRunner.createTable(new Table({
      name: "meal_plan_items",
      columns: [
        ...commonColumns(),
        { name: "mealPlanId", type: "uuid" },
        { name: "recipeId", type: "uuid" },
        { name: "date", type: "date" },
        { name: "mealType", type: "varchar", length: "50" },
        { name: "servings", type: "int", default: 1 },
      ],
      foreignKeys: [
        { columnNames: ["mealPlanId"], referencedTableName: "meal_plans", referencedColumnNames: ["id"], onDelete: "CASCADE" },
        { columnNames: ["recipeId"], referencedTableName: "recipes", referencedColumnNames: ["id"], onDelete: "RESTRICT" },
      ],
      checks: [
        { name: "chk_meal_plan_item_slot", expression: `"mealType" IN ('breakfast', 'lunch', 'dinner', 'snack')` },
        { name: "chk_meal_plan_item_servings", expression: `"servings" BETWEEN 1 AND 100` },
      ],
    }));
  }

  public async down(): Promise<void> {
    throw new Error("Không tự xóa thực đơn; cần kế hoạch rollback dữ liệu được phê duyệt.");
  }
}
