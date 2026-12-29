import "reflect-metadata";
import { describe, expect, it, jest } from "@jest/globals";
import { DataSource, QueryRunner, Table } from "typeorm";
import { entities } from "./models";
import { InventoryTransaction } from "./models/InventoryTransaction";
import { CreateInventoryTransactions1798348000000 } from "./migrations/1798348000000-CreateInventoryTransactions";

class MetadataDataSource extends DataSource {
  async loadMetadata(): Promise<void> {
    await this.buildMetadatas();
  }
}

describe("inventory transaction schema", () => {
  it("keeps the migration columns and relationships aligned with the registered entity", async () => {
    const source = new MetadataDataSource({ type: "postgres", entities });
    await source.loadMetadata();
    const metadata = source.getMetadata(InventoryTransaction);
    const createTable = jest.fn<(table: Table) => Promise<void>>().mockResolvedValue();
    const runner = {
      hasTable: jest.fn<() => Promise<boolean>>().mockResolvedValue(false),
      createTable,
    } as unknown as QueryRunner;

    await new CreateInventoryTransactions1798348000000().up(runner);

    const table = createTable.mock.calls[0][0];
    expect(table.columns.map((column) => column.name).sort()).toEqual(
      metadata.columns.map((column) => column.databaseName).sort(),
    );
    for (const column of table.columns) {
      const entityColumn = metadata.columns.find((item) => item.databaseName === column.name);
      expect(column.isNullable).toBe(entityColumn?.isNullable);
      if (column.type === "numeric") {
        expect([column.precision, column.scale]).toEqual([entityColumn?.precision, entityColumn?.scale]);
      }
      if (column.enum) expect(column.enum).toEqual(entityColumn?.enum);
    }
    expect(table.foreignKeys.map((key) => [key.columnNames[0], key.referencedTableName, key.onDelete]).sort())
      .toEqual(metadata.foreignKeys.map((key) => [key.columnNames[0], key.referencedEntityMetadata.tableName, key.onDelete]).sort());
    const normalize = (expression: string | undefined) => expression?.replace(/\s+/g, " ").trim();
    expect(table.checks.map((check) => [check.name, normalize(check.expression)]).sort())
      .toEqual(metadata.checks.map((check) => [check.name, normalize(check.expression)]).sort());
    expect(table.indices.map((index) => [index.name, index.columnNames.join(",")]).sort())
      .toEqual(metadata.indices.map((index) => [index.name, index.columns.map((column) => column.databaseName).join(",")]).sort());
  });

  it("stops without changing an existing inventory table", async () => {
    const createTable = jest.fn<(table: Table) => Promise<void>>();
    const runner = {
      hasTable: jest.fn<() => Promise<boolean>>().mockResolvedValue(true),
      createTable,
    } as unknown as QueryRunner;

    await expect(new CreateInventoryTransactions1798348000000().up(runner)).rejects.toThrow("đã tồn tại");
    expect(createTable).not.toHaveBeenCalled();
  });
});
