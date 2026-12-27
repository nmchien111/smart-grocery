import { MigrationInterface, QueryRunner } from "typeorm";
import { ensureNoHouseholdRole } from "@/module/permission/householdRoles";

export class AddNoHouseholdRole1798347000000 implements MigrationInterface {
  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query('LOCK TABLE "roles" IN SHARE ROW EXCLUSIVE MODE');
    await ensureNoHouseholdRole(queryRunner.manager);
  }

  public async down(): Promise<void> {
    throw new Error("Không tự xóa vai trò có thể đã được gán cho tài khoản");
  }
}
