import { describe, expect, it, jest } from "@jest/globals";
import { QueryRunner, TableForeignKey } from "typeorm";
import { BackfillFridgeItemHousehold1798320000000 } from "@/database/migrations/1798320000000-BackfillFridgeItemHousehold";

function makeRunner(unresolved: number, hasColumn: boolean, foreignKeys: TableForeignKey[] = []) {
  return {
    hasColumn: jest.fn(async () => hasColumn),
    addColumn: jest.fn(async () => undefined),
    getTable: jest.fn(async () => ({ foreignKeys })),
    dropForeignKey: jest.fn(async (_table: string, _key: TableForeignKey) => undefined),
    createForeignKey: jest.fn(async (_table: string, _key: TableForeignKey) => undefined),
    query: jest.fn(async (sql: string) => sql.includes('AS "unresolved"') ? [{ unresolved }] : []),
  };
}

describe("fridge household backfill migration", () => {
  it("adds a missing column, backfills it and requires a household", async () => {
    const runner = makeRunner(0, false);
    await new BackfillFridgeItemHousehold1798320000000().up(runner as unknown as QueryRunner);
    expect(runner.addColumn).toHaveBeenCalledTimes(1);
    expect(runner.query).toHaveBeenCalledWith(expect.stringContaining('SET "householdId" = list."householdId"'));
    expect(runner.createForeignKey).toHaveBeenCalledWith("fridge_items", expect.objectContaining({
      columnNames: ["householdId"], onDelete: "RESTRICT",
    }));
    expect(runner.query).toHaveBeenCalledWith(expect.stringContaining('ALTER COLUMN "householdId" SET NOT NULL'));
  });

  it("rejects unresolved or conflicting ownership without backfilling", async () => {
    const runner = makeRunner(1, true);
    await expect(new BackfillFridgeItemHousehold1798320000000().up(runner as unknown as QueryRunner))
      .rejects.toThrow("missing or conflicting ownership");
    expect(runner.query).not.toHaveBeenCalledWith(expect.stringContaining('SET "householdId" = list."householdId"'));
    expect(runner.createForeignKey).not.toHaveBeenCalled();
  });

  it("replaces an existing SET NULL foreign key with RESTRICT", async () => {
    const key = new TableForeignKey({
      columnNames: ["householdId"], referencedTableName: "households",
      referencedColumnNames: ["id"], onDelete: "SET NULL",
    });
    const runner = makeRunner(0, true, [key]);
    await new BackfillFridgeItemHousehold1798320000000().up(runner as unknown as QueryRunner);
    expect(runner.dropForeignKey).toHaveBeenCalledWith("fridge_items", key);
    expect(runner.createForeignKey).toHaveBeenCalledWith("fridge_items", expect.objectContaining({ onDelete: "RESTRICT" }));
  });
});
