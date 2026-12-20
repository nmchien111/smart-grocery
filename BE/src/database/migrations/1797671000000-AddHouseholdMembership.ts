import { MigrationInterface, QueryRunner, Table, TableColumnOptions, TableForeignKey, TableIndex } from "typeorm";

const baseColumns = (): TableColumnOptions[] => [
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
];

export class AddHouseholdMembership1797671000000 implements MigrationInterface {
  public async up(queryRunner: QueryRunner): Promise<void> {
    const households = await queryRunner.getTable("households");
    if (!households || households.findColumnByName("code")) {
      throw new Error("Expected the original households schema; reconcile the existing schema before migration.");
    }
    if (await queryRunner.hasTable("household_members") || await queryRunner.hasTable("household_leave_requests")) {
      throw new Error("Household membership tables already exist; reconcile the existing schema before migration.");
    }
    const [{ hasHouseholds }] = await queryRunner.query(
      `SELECT EXISTS (SELECT 1 FROM "households") AS "hasHouseholds"`,
    );
    if (hasHouseholds) {
      throw new Error("Existing households require a reviewed owner and membership backfill before migration.");
    }
    const creatorKey = households.foreignKeys.find((key) =>
      key.columnNames.length === 1 && key.columnNames[0] === "createdById",
    );
    if (!creatorKey) throw new Error("Expected households.createdById foreign key.");

    await queryRunner.query(`ALTER TABLE "households" ALTER COLUMN "name" TYPE varchar(120)`);
    await queryRunner.dropForeignKey("households", creatorKey);
    await queryRunner.query(`ALTER TABLE "households" ALTER COLUMN "createdById" DROP NOT NULL`);
    await queryRunner.query(`ALTER TABLE "households"
      ADD COLUMN "code" varchar(50),
      ADD COLUMN "inviteCode" varchar(32),
      ADD COLUMN "inviteExpiresAt" timestamptz,
      ADD COLUMN "isActive" boolean NOT NULL DEFAULT true,
      ADD COLUMN "lastOwnerId" uuid`);
    await queryRunner.query(`CREATE TYPE "households_status_enum" AS ENUM ('ACTIVE', 'ARCHIVED')`);
    await queryRunner.query(`ALTER TABLE "households" ADD COLUMN "status" "households_status_enum" NOT NULL DEFAULT 'ACTIVE'`);
    await queryRunner.createIndex("households", new TableIndex({ columnNames: ["inviteCode"], isUnique: true }));
    await queryRunner.createForeignKey("households", new TableForeignKey({
      columnNames: ["createdById"], referencedTableName: "users", referencedColumnNames: ["id"], onDelete: "SET NULL",
    }));
    await queryRunner.createForeignKey("households", new TableForeignKey({
      columnNames: ["lastOwnerId"], referencedTableName: "users", referencedColumnNames: ["id"], onDelete: "SET NULL",
    }));

    await queryRunner.createTable(new Table({
      name: "household_members",
      columns: [
        ...baseColumns(),
        { name: "householdId", type: "uuid" },
        { name: "userId", type: "uuid" },
        { name: "role", type: "enum", enumName: "household_members_role_enum", enum: ["OWNER", "MEMBER"], default: "'MEMBER'" },
        { name: "joinedAt", type: "timestamptz", default: "now()" },
        { name: "leftAt", type: "timestamptz", isNullable: true },
      ],
      foreignKeys: [
        { columnNames: ["householdId"], referencedTableName: "households", referencedColumnNames: ["id"], onDelete: "CASCADE" },
        { columnNames: ["userId"], referencedTableName: "users", referencedColumnNames: ["id"], onDelete: "CASCADE" },
      ],
      indices: [
        { name: "uq_hm_active_user", columnNames: ["userId"], isUnique: true, where: '"leftAt" IS NULL AND "deletedAt" IS NULL' },
        { name: "uq_hm_active_household_user", columnNames: ["householdId", "userId"], isUnique: true, where: '"leftAt" IS NULL AND "deletedAt" IS NULL' },
        { name: "idx_hm_household_role_active", columnNames: ["householdId", "role"], where: '"leftAt" IS NULL AND "deletedAt" IS NULL' },
      ],
    }));
    await queryRunner.createTable(new Table({
      name: "household_leave_requests",
      columns: [
        ...baseColumns(),
        { name: "memberId", type: "uuid" },
        { name: "status", type: "enum", enumName: "household_leave_requests_status_enum", enum: ["PENDING", "APPROVED", "REJECTED"], default: "'PENDING'" },
        { name: "decidedById", type: "uuid", isNullable: true },
        { name: "decidedAt", type: "timestamptz", isNullable: true },
      ],
      foreignKeys: [
        { columnNames: ["memberId"], referencedTableName: "household_members", referencedColumnNames: ["id"], onDelete: "RESTRICT" },
        { columnNames: ["decidedById"], referencedTableName: "users", referencedColumnNames: ["id"], onDelete: "SET NULL" },
      ],
      indices: [
        { name: "uq_household_leave_request_pending", columnNames: ["memberId"], isUnique: true, where: `"status" = 'PENDING' AND "deletedAt" IS NULL` },
      ],
    }));
  }

  public async down(): Promise<void> {
    throw new Error("Rollback requires a reviewed data migration; household membership data must not be dropped automatically.");
  }
}
