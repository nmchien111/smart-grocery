import { MigrationInterface, QueryRunner, TableColumn } from "typeorm";

export class AddDietaryAiConsent1798352000000 implements MigrationInterface {
  public async up(queryRunner: QueryRunner): Promise<void> {
    const table = await queryRunner.getTable("household_members");
    if (!table) throw new Error("Không tìm thấy bảng thành viên gia đình.");
    const column = table.findColumnByName("aiDietaryConsent");
    if (column) {
      if (column.type !== "boolean" || column.isNullable || String(column.default) !== "false") {
        throw new Error("Cột đồng ý dùng hồ sơ AI không đúng schema; cần đối soát.");
      }
      return;
    }
    await queryRunner.addColumn("household_members", new TableColumn({
      name: "aiDietaryConsent",
      type: "boolean",
      isNullable: false,
      default: false,
    }));
  }

  public async down(): Promise<void> {
    throw new Error("Không tự xóa trạng thái đồng ý; cần kế hoạch rollback dữ liệu được phê duyệt.");
  }
}
