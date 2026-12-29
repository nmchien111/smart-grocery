import "reflect-metadata";
import { describe, expect, it, jest } from "@jest/globals";
import { DataSource, QueryRunner, Table } from "typeorm";
import { entities } from "./models";
import { MealPlan } from "./models/MealPlan";
import { MealPlanItem } from "./models/MealPlanItem";
import { CreateWeeklyMealPlans1798351000000 } from "./migrations/1798351000000-CreateWeeklyMealPlans";

class MetadataDataSource extends DataSource {
  async loadMetadata(): Promise<void> {
    await this.buildMetadatas();
  }
}

describe("weekly meal plan migration", () => {
  it("matches the registered entities and preserves recipe references", async () => {
    const source = new MetadataDataSource({ type: "postgres", entities });
    await source.loadMetadata();
    const createTable = jest.fn<(table: Table) => Promise<void>>().mockResolvedValue();
    const runner = {
      hasTable: jest.fn<() => Promise<boolean>>().mockResolvedValue(false),
      createTable,
    } as unknown as QueryRunner;
    await new CreateWeeklyMealPlans1798351000000().up(runner);

    for (const [index, entity] of [MealPlan, MealPlanItem].entries()) {
      const table = createTable.mock.calls[index][0];
      const metadata = source.getMetadata(entity);
      expect(table.columns.map((column) => column.name).sort())
        .toEqual(metadata.columns.map((column) => column.databaseName).sort());
      for (const column of table.columns) {
        expect(column.isNullable).toBe(metadata.columns.find((item) => item.databaseName === column.name)?.isNullable);
      }
      expect(table.foreignKeys.map((key) => [key.columnNames[0], key.referencedTableName, key.onDelete]).sort())
        .toEqual(metadata.foreignKeys.map((key) => [key.columnNames[0], key.referencedEntityMetadata.tableName, key.onDelete]).sort());
      const normalize = (expression: string | undefined) => expression?.replace(/\s+/g, " ").trim();
      expect(table.checks.map((check) => [check.name, normalize(check.expression)]).sort())
        .toEqual(metadata.checks.map((check) => [check.name, normalize(check.expression)]).sort());
    }
    const index = createTable.mock.calls[0][0].indices.find((item) => item.name === "uq_meal_plans_household_week");
    expect(index).toMatchObject({ isUnique: true, columnNames: ["householdId", "startDate"], where: '"deletedAt" IS NULL' });
  });

  it("does not alter existing meal plan tables", async () => {
    const createTable = jest.fn<(table: Table) => Promise<void>>();
    const runner = {
      hasTable: jest.fn<() => Promise<boolean>>().mockResolvedValue(true),
      createTable,
    } as unknown as QueryRunner;
    await expect(new CreateWeeklyMealPlans1798351000000().up(runner)).rejects.toThrow("đã tồn tại");
    expect(createTable).not.toHaveBeenCalled();
  });
});
