import { MigrationInterface, QueryRunner, TableColumn } from "typeorm";

export class AddShoppingDate1798350000000 implements MigrationInterface {
  public async up(queryRunner: QueryRunner): Promise<void> {
    const table = await queryRunner.getTable("shopping_lists");
    if (!table) throw new Error("Không tìm thấy bảng danh sách mua sắm.");
    const column = table.findColumnByName("shoppingDate");
    if (column && column.type !== "date") {
      throw new Error("Cột ngày đi mua không đúng kiểu; cần đối soát schema.");
    }
    if (!column) {
      await queryRunner.addColumn("shopping_lists", new TableColumn({
        name: "shoppingDate",
        type: "date",
        isNullable: true,
      }));
    }
    await queryRunner.query(
      'UPDATE "shopping_lists" SET "shoppingDate" = CAST("createdAt" AS date) WHERE "shoppingDate" IS NULL',
    );
  }

  public async down(): Promise<void> {
    throw new Error("Không tự xóa ngày đi mua; cần kế hoạch rollback dữ liệu được phê duyệt.");
  }
}
