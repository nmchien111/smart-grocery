import "reflect-metadata";
import { describe, expect, it, jest } from "@jest/globals";
import { DataSource, QueryRunner, Table, TableForeignKey } from "typeorm";
import { entities } from "@/database/models";
import { Unit } from "@/database/models/Unit";
import { IngredientUnitConversions1798220000000 } from "@/database/migrations/1798220000000-IngredientUnitConversions";

class MetadataDataSource extends DataSource {
  async prepare(): Promise<void> {
    await this.buildMetadatas();
  }
}

describe("Ingredient conversion schema", () => {
  it("registers fractional rates, an active uniqueness index and a restrictive unit foreign key", async () => {
    const source = new MetadataDataSource({ type: "postgres", entities });
    await source.prepare();
    const metadata = source.getMetadata(Unit);
    expect(metadata.findColumnWithPropertyName("conversionRate")).toMatchObject({
      type: "numeric", precision: 18, scale: 6,
    });
    expect(metadata.indices.find((index) => index.name === "uq_units_active_ingredient_unit"))
      .toMatchObject({ isUnique: true, where: '"ingredientId" IS NOT NULL AND "unitId" IS NOT NULL AND "deletedAt" IS NULL' });
    expect(metadata.checks.find((check) => check.name === "chk_units_ingredient_conversion_rate")?.expression)
      .toBe(`"ingredientId" IS NULL OR ("conversionRate" > 0 AND "conversionRate" <> 'NaN'::numeric)`);
    expect(metadata.relations.find((relation) => relation.propertyName === "unit")?.onDelete).toBe("RESTRICT");
  });

  it("refuses to revert rates that cannot fit in an integer", async () => {
    const query = jest.fn<() => Promise<object[]>>(async () => [{ hasFraction: true }]);
    const runner = { query } as unknown as QueryRunner;
    await expect(new IngredientUnitConversions1798220000000().down(runner)).rejects.toThrow("without losing data");
    expect(query).toHaveBeenCalledTimes(1);
  });

  it("keeps the existing foreign key name and makes unit deletion restrictive", async () => {
    const key = new TableForeignKey({
      name: "existing_fk",
      columnNames: ["unitId"],
      referencedTableName: "attributes",
      referencedColumnNames: ["id"],
      onDelete: "SET NULL",
    });
    const createForeignKey = jest.fn<(table: string, key: TableForeignKey) => Promise<void>>(async () => undefined);
    const runner = {
      getTable: jest.fn(async () => new Table({ name: "units", foreignKeys: [key] })),
      dropForeignKey: jest.fn(async () => undefined),
      createForeignKey,
      query: jest.fn(async () => []),
    } as unknown as QueryRunner;
    await new IngredientUnitConversions1798220000000().up(runner);
    expect(createForeignKey).toHaveBeenCalledWith("units", expect.objectContaining({
      name: "existing_fk",
      onDelete: "RESTRICT",
    }));
  });
});
