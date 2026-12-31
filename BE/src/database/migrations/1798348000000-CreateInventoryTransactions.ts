import { MigrationInterface, QueryRunner, Table } from "typeorm";

export class CreateInventoryTransactions1798348000000 implements MigrationInterface {
  public async up(queryRunner: QueryRunner): Promise<void> {
    if (await queryRunner.hasTable("inventory_transactions")) {
      throw new Error("inventory_transactions đã tồn tại; cần đối soát schema và dữ liệu trước khi migration.");
    }

    await queryRunner.createTable(new Table({
      name: "inventory_transactions",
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
        { name: "householdId", type: "uuid" },
        { name: "fridgeItemId", type: "uuid" },
        { name: "ingredientId", type: "uuid" },
        { name: "unitId", type: "uuid" },
        {
          name: "transactionType",
          type: "enum",
          enumName: "inventory_transactions_transaction_type_enum",
          enum: ["purchase_in", "cook_out", "waste", "manual_adjust"],
        },
        {
          name: "wasteReason",
          type: "enum",
          enumName: "inventory_transactions_waste_reason_enum",
          enum: ["expired", "spoiled", "spilled", "other"],
          isNullable: true,
        },
        { name: "quantityDelta", type: "numeric", precision: 10, scale: 2 },
        { name: "quantityBefore", type: "numeric", precision: 10, scale: 2 },
        { name: "quantityAfter", type: "numeric", precision: 10, scale: 2 },
        { name: "unitCost", type: "numeric", precision: 21, scale: 6, isNullable: true },
        { name: "valueDelta", type: "numeric", precision: 15, scale: 2, isNullable: true },
        {
          name: "referenceType",
          type: "enum",
          enumName: "inventory_transactions_reference_type_enum",
          enum: ["shoppingList", "adjustment", "cook", "waste"],
          isNullable: true,
        },
        { name: "referenceId", type: "uuid", isNullable: true },
        { name: "referenceDetailId", type: "uuid", isNullable: true },
        { name: "actorId", type: "uuid", isNullable: true },
      ],
      foreignKeys: [
        { columnNames: ["householdId"], referencedTableName: "households", referencedColumnNames: ["id"], onDelete: "RESTRICT" },
        { columnNames: ["fridgeItemId"], referencedTableName: "fridge_items", referencedColumnNames: ["id"], onDelete: "RESTRICT" },
        { columnNames: ["ingredientId"], referencedTableName: "ingredients", referencedColumnNames: ["id"], onDelete: "RESTRICT" },
        { columnNames: ["unitId"], referencedTableName: "attributes", referencedColumnNames: ["id"], onDelete: "RESTRICT" },
        { columnNames: ["actorId"], referencedTableName: "users", referencedColumnNames: ["id"], onDelete: "SET NULL" },
      ],
      checks: [
        {
          name: "chk_inventory_transaction_quantities",
          expression: `"quantityBefore" >= 0 AND "quantityAfter" >= 0 AND "quantityDelta" <> 0
            AND "quantityBefore" <> 'NaN'::numeric AND "quantityAfter" <> 'NaN'::numeric
            AND "quantityDelta" <> 'NaN'::numeric
            AND "quantityAfter" = "quantityBefore" + "quantityDelta"`,
        },
        {
          name: "chk_inventory_transaction_costs",
          expression: `("unitCost" IS NULL OR ("unitCost" >= 0 AND "unitCost" <> 'NaN'::numeric))
            AND ("valueDelta" IS NULL OR "valueDelta" <> 'NaN'::numeric)`,
        },
        {
          name: "chk_inventory_transaction_waste",
          expression: `("transactionType" = 'waste' AND "wasteReason" IS NOT NULL AND "quantityDelta" < 0)
            OR ("transactionType" <> 'waste' AND "wasteReason" IS NULL)`,
        },
      ],
      indices: [
        { name: "idx_inventory_transactions_household_created", columnNames: ["householdId", "createdAt"] },
        { name: "idx_inventory_transactions_fridge_item_created", columnNames: ["fridgeItemId", "createdAt"] },
      ],
    }));
  }

  public async down(): Promise<void> {
    throw new Error("Không tự xóa lịch sử tồn kho; cần kế hoạch rollback dữ liệu đã được phê duyệt.");
  }
}
