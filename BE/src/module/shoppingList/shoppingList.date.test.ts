import "reflect-metadata";
import { beforeEach, describe, expect, it, jest } from "@jest/globals";
import DatabaseConfig from "@/config/database";
import { getShoppingHouseholdId } from "./shoppingList.access";
import { ShoppingListRepository } from "./shoppingList.repository";
import { ShoppingListService } from "./shoppingList.service";
import { CreateShoppingListSchema, ShoppingListQuerySchema, UpdateShoppingListSchema } from "./shoppingList.validator";

const queryBuilder = {
  select: jest.fn().mockReturnThis(),
  where: jest.fn().mockReturnThis(),
  andWhere: jest.fn().mockReturnThis(),
  orderBy: jest.fn().mockReturnThis(),
  addOrderBy: jest.fn().mockReturnThis(),
  skip: jest.fn().mockReturnThis(),
  take: jest.fn().mockReturnThis(),
  getManyAndCount: jest.fn<() => Promise<[never[], number]>>().mockResolvedValue([[], 0]),
};
const manager = { createQueryBuilder: jest.fn(() => queryBuilder) };

jest.mock("@/config/database", () => ({ __esModule: true, default: { manager: {} } }));
jest.mock("@/shared/base/BaseService", () => ({ BaseService: class {} }));
jest.mock("./shoppingList.access", () => ({ getShoppingHouseholdId: jest.fn() }));

describe("Shopping list dates", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    Object.assign(DatabaseConfig.manager, manager);
    jest.mocked(getShoppingHouseholdId).mockResolvedValue("household");
  });

  it("validates the planned date on creation and updates", () => {
    const data = {
      name: "Đi chợ",
      householdId: "5c28a315-4739-4c7d-b879-1978989e1d3d",
    };
    expect(CreateShoppingListSchema.safeParse(data).success).toBe(false);
    expect(CreateShoppingListSchema.safeParse({ ...data, shoppingDate: "2026-02-29" }).success).toBe(false);
    expect(CreateShoppingListSchema.safeParse({ ...data, shoppingDate: "2026-12-28" }).success).toBe(true);
    expect(UpdateShoppingListSchema.safeParse({ shoppingDate: "2026-12-28" }).success).toBe(true);
    expect(UpdateShoppingListSchema.safeParse({ shoppingDate: "invalid" }).success).toBe(false);
  });

  it("accepts inclusive single-day ranges and rejects reversed ranges", () => {
    expect(ShoppingListQuerySchema.safeParse({ fromDate: "2026-12-28", toDate: "2026-12-28" }).success).toBe(true);
    expect(ShoppingListQuerySchema.safeParse({ fromDate: "2026-12-29", toDate: "2026-12-28" }).success).toBe(false);
  });

  it("filters within the user's household before pagination, including legacy dates", async () => {
    const service = new ShoppingListService({} as ShoppingListRepository);
    await service.listForUser("user", ShoppingListQuerySchema.parse({
      fromDate: "2026-12-26", toDate: "2026-12-28", page: 2, size: 10,
    }));

    expect(queryBuilder.where).toHaveBeenCalledWith("list.householdId = :householdId", { householdId: "household" });
    expect(queryBuilder.andWhere).toHaveBeenCalledWith(
      'COALESCE(list."shoppingDate", CAST(list."createdAt" AS date)) >= :fromDate',
      { fromDate: "2026-12-26" },
    );
    expect(queryBuilder.andWhere).toHaveBeenCalledWith(
      'COALESCE(list."shoppingDate", CAST(list."createdAt" AS date)) <= :toDate',
      { toDate: "2026-12-28" },
    );
    expect(queryBuilder.skip).toHaveBeenCalledWith(10);
    expect(queryBuilder.take).toHaveBeenCalledWith(10);
  });
});
