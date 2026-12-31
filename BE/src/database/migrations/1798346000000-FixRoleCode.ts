import { MigrationInterface, QueryRunner, TableColumn } from "typeorm";

export class FixRoleCode1798346000000 implements MigrationInterface {
  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query('LOCK TABLE "roles" IN SHARE ROW EXCLUSIVE MODE');

    if (!(await queryRunner.hasColumn("roles", "code"))) {
      await queryRunner.addColumn("roles", new TableColumn({
        name: "code",
        type: "enum",
        enum: ["no_household", "owner", "member"],
        isNullable: true,
      }));
    } else {
      await queryRunner.query('ALTER TABLE "roles" ALTER COLUMN "code" DROP DEFAULT');
      await queryRunner.query('ALTER TABLE "roles" ALTER COLUMN "code" DROP NOT NULL');
    }

    await queryRunner.query(`
      UPDATE "roles"
      SET "code" = NULL
      WHERE "type" = 'system' AND "code" = 'no_household'
    `);

    const duplicates: { code: string }[] = await queryRunner.query(`
      SELECT "code"
      FROM "roles"
      WHERE "code" IS NOT NULL
      GROUP BY "code"
      HAVING COUNT(*) > 1
    `);
    if (duplicates.length > 0) {
      throw new Error("Role codes bị trùng; cần kiểm tra và xử lý dữ liệu trước khi migration");
    }

    await queryRunner.query(`
      CREATE UNIQUE INDEX "uq_roles_special_code"
      ON "roles" ("code") WHERE "code" IS NOT NULL
    `);
  }

  public async down(): Promise<void> {
    throw new Error("Không tự khôi phục default code có thể làm sai role");
  }
}
