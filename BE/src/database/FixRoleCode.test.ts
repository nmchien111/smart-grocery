import { describe, expect, it, jest } from "@jest/globals";
import { QueryRunner, TableColumn } from "typeorm";
import { FixRoleCode1798346000000 } from "./migrations/1798346000000-FixRoleCode";

describe("role code migration", () => {
  it("removes the old default and clears the incorrect system code", async () => {
    const query = jest.fn<(sql: string) => Promise<unknown>>(async (sql) =>
      sql.includes("HAVING COUNT") ? [] : undefined,
    );
    const runner = {
      hasColumn: jest.fn<() => Promise<boolean>>().mockResolvedValue(true),
      query,
    } as unknown as QueryRunner;

    await new FixRoleCode1798346000000().up(runner);

    expect(query).toHaveBeenCalledWith('ALTER TABLE "roles" ALTER COLUMN "code" DROP DEFAULT');
    expect(query).toHaveBeenCalledWith(expect.stringContaining(`"type" = 'system' AND "code" = 'no_household'`));
    expect(query).toHaveBeenCalledWith(expect.stringContaining('CREATE UNIQUE INDEX "uq_roles_special_code"'));
  });

  it("creates a nullable code column when absent", async () => {
    const addColumn = jest.fn<(table: string, column: TableColumn) => Promise<void>>().mockResolvedValue();
    const runner = {
      hasColumn: jest.fn<() => Promise<boolean>>().mockResolvedValue(false),
      addColumn,
      query: jest.fn<(sql: string) => Promise<unknown>>(async (sql) =>
        sql.includes("HAVING COUNT") ? [] : undefined,
      ),
    } as unknown as QueryRunner;

    await new FixRoleCode1798346000000().up(runner);

    expect(addColumn).toHaveBeenCalledWith("roles", expect.any(TableColumn));
    expect(addColumn.mock.calls[0][1]).toMatchObject({ name: "code", isNullable: true });
  });

  it("stops rather than altering ambiguous duplicate user codes", async () => {
    const query = jest.fn<(sql: string) => Promise<unknown>>(async (sql) =>
      sql.includes("HAVING COUNT") ? [{ code: "no_household" }] : undefined,
    );
    const runner = {
      hasColumn: jest.fn<() => Promise<boolean>>().mockResolvedValue(true),
      query,
    } as unknown as QueryRunner;

    await expect(new FixRoleCode1798346000000().up(runner)).rejects.toThrow("Role codes bị trùng");
    expect(query).not.toHaveBeenCalledWith(expect.stringContaining("CREATE UNIQUE INDEX"));
  });
});
