import { beforeEach, describe, expect, it, jest } from "@jest/globals";
import { QueryRunner, TableForeignKey } from "typeorm";
import { RecipeIngredientAttributeUnit1798353000000 } from "@/database/migrations/1798353000000-RecipeIngredientAttributeUnit";

describe("recipe unit migration safeguards", () => {
  const query = jest.fn<(sql: string) => Promise<unknown>>();
  const getTable = jest.fn<() => Promise<{ foreignKeys: TableForeignKey[] }>>();
  const dropForeignKey = jest.fn<(table: string, key: TableForeignKey) => Promise<void>>();
  const createForeignKey = jest.fn<(table: string, key: TableForeignKey) => Promise<void>>();
  const runner = { query, getTable, dropForeignKey, createForeignKey } as unknown as QueryRunner;
  const migration = new RecipeIngredientAttributeUnit1798353000000();

  beforeEach(() => {
    jest.resetAllMocks();
    query.mockResolvedValue(undefined);
  });

  it("stops before changing the foreign key when old units cannot be mapped", async () => {
    query.mockResolvedValueOnce(undefined).mockResolvedValueOnce([{ invalid: true }]);
    await expect(migration.up(runner)).rejects.toThrow("reconcile existing data");
    expect(dropForeignKey).not.toHaveBeenCalled();
    expect(createForeignKey).not.toHaveBeenCalled();
  });

  it("maps unit IDs before creating the attribute foreign key", async () => {
    query.mockResolvedValueOnce(undefined).mockResolvedValueOnce([{ invalid: false }]);
    getTable.mockResolvedValue({ foreignKeys: [new TableForeignKey({
      name: "FK_recipe_unit", columnNames: ["unitId"], referencedTableName: "units", referencedColumnNames: ["id"],
    })] });
    await migration.up(runner);
    expect(query).toHaveBeenLastCalledWith(expect.stringContaining('SET "unitId" = u."unitId"'));
    expect(createForeignKey).toHaveBeenCalledWith("recipe_ingredients", expect.objectContaining({
      referencedTableName: "attributes", onDelete: "RESTRICT",
    }));
  });

  it("refuses rollback when an attribute does not map to exactly one old unit", async () => {
    query.mockResolvedValueOnce(undefined).mockResolvedValueOnce([{ invalid: true }]);
    await expect(migration.down(runner)).rejects.toThrow("without losing or guessing data");
    expect(dropForeignKey).not.toHaveBeenCalled();
  });
});
