import { describe, expect, it, jest } from "@jest/globals";
import { QueryRunner, Table, TableColumn } from "typeorm";
import { AddDietaryAiConsent1798352000000 } from "./migrations/1798352000000-AddDietaryAiConsent";
import { AddGeminiDietaryConsent1798354000000 } from "./migrations/1798354000000-AddGeminiDietaryConsent";

describe("dietary AI consent migration", () => {
  it("adds a non-null consent column defaulting to false", async () => {
    const addColumn = jest.fn<(table: string, column: TableColumn) => Promise<void>>().mockResolvedValue();
    const runner = {
      getTable: jest.fn<() => Promise<Table>>().mockResolvedValue(new Table({ name: "household_members" })),
      addColumn,
    } as unknown as QueryRunner;
    await new AddDietaryAiConsent1798352000000().up(runner);
    expect(addColumn).toHaveBeenCalledWith("household_members", expect.objectContaining({
      name: "aiDietaryConsent", type: "boolean", isNullable: false, default: false,
    }));
  });

  describe("Gemini dietary consent migration", () => {
    it("adds independent consent with a false default and does not erase it on rollback", async () => {
      const addColumn = jest.fn<(table: string, column: TableColumn) => Promise<void>>().mockResolvedValue();
      const runner = {
        getTable: jest.fn<() => Promise<Table>>().mockResolvedValue(new Table({ name: "household_members" })),
        addColumn,
      } as unknown as QueryRunner;
      const migration = new AddGeminiDietaryConsent1798354000000();
      await migration.up(runner);
      expect(addColumn).toHaveBeenCalledWith("household_members", expect.objectContaining({
        name: "geminiDietaryConsent", type: "boolean", isNullable: false, default: false,
      }));
      await expect(migration.down()).rejects.toThrow("rollback");
    });

    it("refuses an incompatible existing column", async () => {
      const runner = {
        getTable: jest.fn<() => Promise<Table>>().mockResolvedValue(new Table({
          name: "household_members",
          columns: [{ name: "geminiDietaryConsent", type: "boolean", isNullable: true }],
        })),
      } as unknown as QueryRunner;
      await expect(new AddGeminiDietaryConsent1798354000000().up(runner)).rejects.toThrow("schema");
    });
  });

  it("refuses an incompatible existing column", async () => {
    const runner = {
      getTable: jest.fn<() => Promise<Table>>().mockResolvedValue(new Table({
        name: "household_members",
        columns: [{ name: "aiDietaryConsent", type: "boolean", isNullable: true }],
      })),
    } as unknown as QueryRunner;
    await expect(new AddDietaryAiConsent1798352000000().up(runner)).rejects.toThrow("schema");
  });
});
