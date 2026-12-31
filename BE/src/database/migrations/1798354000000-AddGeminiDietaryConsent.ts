import { MigrationInterface, QueryRunner, TableColumn } from "typeorm";

export class AddGeminiDietaryConsent1798354000000 implements MigrationInterface {
  public async up(queryRunner: QueryRunner): Promise<void> {
    const table = await queryRunner.getTable("household_members");
    if (!table) throw new Error("Không tìm thấy bảng thành viên gia đình.");
    const column = table.findColumnByName("geminiDietaryConsent");
    if (column) {
      if (column.type !== "boolean" || column.isNullable || String(column.default) !== "false") {
        throw new Error("Cột đồng ý Gemini không đúng schema; cần đối soát.");
      }
      return;
    }
    await queryRunner.addColumn("household_members", new TableColumn({
      name: "geminiDietaryConsent",
      type: "boolean",
      isNullable: false,
      default: false,
    }));
  }

  public async down(): Promise<void> {
    throw new Error("Không tự xóa trạng thái đồng ý; cần kế hoạch rollback dữ liệu được phê duyệt.");
  }
}
