import "reflect-metadata";
import { describe, expect, it, jest } from "@jest/globals";
import { DataSource, QueryRunner, Table } from "typeorm";
import { entities } from "@/database/models";
import { HouseholdMember } from "@/database/models/HouseholdMember";
import { HouseholdLeaveRequest } from "@/database/models/HouseholdLeaveRequest";
import { AddHouseholdMembership1797671000000 } from "@/database/migrations/1797671000000-AddHouseholdMembership";
import { FridgeItem } from "@/database/models/FridgeItem";
import { ShoppingList } from "@/database/models/ShoppingList";

class MetadataDataSource extends DataSource {
  async prepare(): Promise<void> {
    await this.buildMetadatas();
  }
}

describe("Household schema", () => {
  it("does not register unfinished household-data entities for synchronization", () => {
    expect(entities).not.toContain(FridgeItem);
    expect(entities).not.toContain(ShoppingList);
  });

  it("registers the active membership and pending-request indexes", async () => {
    const source = new MetadataDataSource({ type: "postgres", entities });
    await source.prepare();
    const members = source.getMetadata(HouseholdMember);
    const requests = source.getMetadata(HouseholdLeaveRequest);
    expect(members.indices.find((index) => index.name === "uq_hm_active_user")).toMatchObject({
      isUnique: true,
      where: '"leftAt" IS NULL AND "deletedAt" IS NULL',
    });
    expect(requests.indices.find((index) => index.name === "uq_household_leave_request_pending")).toMatchObject({
      isUnique: true,
      where: `"status" = 'PENDING' AND "deletedAt" IS NULL`,
    });
  });

  it("defines membership and request tables without accessing a database", async () => {
    const tables: Table[] = [];
    const runner = {
      getTable: jest.fn(async () => ({
        findColumnByName: () => undefined,
        foreignKeys: [{ columnNames: ["createdById"] }],
      })),
      hasTable: jest.fn(async () => false),
      query: jest.fn(async (sql: string) => sql.startsWith("SELECT") ? [{ hasHouseholds: false }] : []),
      dropForeignKey: jest.fn(async () => undefined),
      createForeignKey: jest.fn(async () => undefined),
      createIndex: jest.fn(async () => undefined),
      createTable: jest.fn(async (table: Table) => { tables.push(table); }),
    } as unknown as QueryRunner;
    await new AddHouseholdMembership1797671000000().up(runner);
    const members = tables.find((table) => table.name === "household_members");
    const requests = tables.find((table) => table.name === "household_leave_requests");
    expect(members?.columns.find((column) => column.name === "leftAt")?.isNullable).toBe(true);
    expect(members?.indices.find((index) => index.name === "uq_hm_active_user")?.isUnique).toBe(true);
    expect(requests?.indices.find((index) => index.name === "uq_household_leave_request_pending")?.isUnique).toBe(true);
  });

  it("refuses to migrate when household membership tables already exist", async () => {
    const runner = {
      getTable: jest.fn(async () => ({ findColumnByName: () => undefined })),
      hasTable: jest.fn(async () => true),
    } as unknown as QueryRunner;
    await expect(new AddHouseholdMembership1797671000000().up(runner)).rejects.toThrow("already exist");
  });

  it("refuses to migrate existing households without a reviewed backfill", async () => {
    const runner = {
      getTable: jest.fn(async () => ({ findColumnByName: () => undefined })),
      hasTable: jest.fn(async () => false),
      query: jest.fn(async () => [{ hasHouseholds: true }]),
    } as unknown as QueryRunner;
    await expect(new AddHouseholdMembership1797671000000().up(runner)).rejects.toThrow("backfill");
  });
});
