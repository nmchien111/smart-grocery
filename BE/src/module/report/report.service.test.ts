import "reflect-metadata";
import { afterAll, beforeAll, beforeEach, describe, expect, it, jest } from "@jest/globals";
import { DataSource, EntityManager, EntitySchema } from "typeorm";
import dayjs from "dayjs";
import utc from "dayjs/plugin/utc";
import timezone from "dayjs/plugin/timezone";
import DatabaseConfig from "@/config/database";
import { Attribute } from "@/database/models/Attribute";
import { FridgeItem } from "@/database/models/FridgeItem";
import { Ingredient } from "@/database/models/Ingredient";
import { InventoryTransaction } from "@/database/models/InventoryTransaction";
import { MealPlan } from "@/database/models/MealPlan";
import { MealPlanItem } from "@/database/models/MealPlanItem";
import { Unit } from "@/database/models/Unit";
import { getShoppingHouseholdId } from "@/module/shoppingList/shoppingList.access";
import { ForbiddenError } from "@/shared/types/errors";
import { ReportRepository } from "./report.repository";
import { ReportService } from "./report.service";
import { ReportQuerySchema } from "./report.validator";

dayjs.extend(utc);
dayjs.extend(timezone);

jest.mock("@/config/database", () => ({ __esModule: true, default: {} }));
jest.mock("@/module/shoppingList/shoppingList.access", () => ({ getShoppingHouseholdId: jest.fn() }));

describe("household report", () => {
  let source: DataSource;
  const service = new ReportService(new ReportRepository());
  const today = dayjs().tz("Asia/Ho_Chi_Minh").format("YYYY-MM-DD");
  const dateAt = (offset: number) => dayjs.utc(today).add(offset, "day").format("YYYY-MM-DD");

  beforeAll(async () => {
    const named = <T extends Attribute>(name: string, target: new () => T) => new EntitySchema<T>({
      name, target,
      columns: {
        id: { type: "varchar", primary: true },
        name: { type: "varchar" },
        deletedAt: { type: "datetime", nullable: true, deleteDate: true },
      },
    });
    const ingredient = new EntitySchema<Ingredient>({
      name: "ReportIngredient", target: Ingredient,
      columns: {
        id: { type: "varchar", primary: true },
        name: { type: "varchar" },
        categoryId: { type: "varchar", nullable: true },
        baseUnitId: { type: "varchar" },
        deletedAt: { type: "datetime", nullable: true, deleteDate: true },
      },
      relations: {
        category: { type: "many-to-one", target: "Attribute", joinColumn: { name: "categoryId" }, nullable: true },
        baseUnit: { type: "many-to-one", target: "Attribute", joinColumn: { name: "baseUnitId" } },
      },
    });
    const conversion = new EntitySchema<Unit>({
      name: "ReportConversion", target: Unit,
      columns: {
        id: { type: "varchar", primary: true },
        ingredientId: { type: "varchar", nullable: true },
        unitId: { type: "varchar", nullable: true },
        conversionRate: { type: "numeric" },
        deletedAt: { type: "datetime", nullable: true, deleteDate: true },
      },
    });
    const fridge = new EntitySchema<FridgeItem>({
      name: "ReportFridge", target: FridgeItem,
      columns: {
        id: { type: "varchar", primary: true }, householdId: { type: "varchar" },
        quantity: { type: "numeric" }, status: { type: "varchar" },
        expiryDate: { type: "datetime", nullable: true },
        deletedAt: { type: "datetime", nullable: true, deleteDate: true },
      },
    });
    const tx = new EntitySchema<InventoryTransaction>({
      name: "ReportTransaction", target: InventoryTransaction,
      columns: {
        id: { type: "varchar", primary: true }, householdId: { type: "varchar" },
        ingredientId: { type: "varchar" }, unitId: { type: "varchar" },
        transactionType: { type: "varchar" }, wasteReason: { type: "varchar", nullable: true },
        quantityDelta: { type: "numeric" }, valueDelta: { type: "numeric", nullable: true },
        createdAt: { type: "datetime" }, deletedAt: { type: "datetime", nullable: true, deleteDate: true },
      },
      relations: {
        ingredient: { type: "many-to-one", target: "Ingredient", joinColumn: { name: "ingredientId" } },
        unit: { type: "many-to-one", target: "Attribute", joinColumn: { name: "unitId" } },
      },
    });
    const plan = new EntitySchema<MealPlan>({
      name: "ReportPlan", target: MealPlan,
      columns: {
        id: { type: "varchar", primary: true }, householdId: { type: "varchar" },
        deletedAt: { type: "datetime", nullable: true, deleteDate: true },
      },
    });
    const item = new EntitySchema<MealPlanItem>({
      name: "ReportPlanItem", target: MealPlanItem,
      columns: {
        id: { type: "varchar", primary: true }, mealPlanId: { type: "varchar" },
        date: { type: "date" }, mealType: { type: "varchar" },
        deletedAt: { type: "datetime", nullable: true, deleteDate: true },
      },
      relations: {
        mealPlan: { type: "many-to-one", target: "MealPlan", joinColumn: { name: "mealPlanId" } },
      },
    });
    source = new DataSource({
      type: "sqlite", database: ":memory:", synchronize: true,
      entities: [ingredient, named("ReportUnit", Attribute), conversion, fridge, tx, plan, item],
    });
    await source.initialize();
    await source.manager.insert(Attribute, [
      { id: "kg", name: "kg" }, { id: "g", name: "g" },
      { id: "tiny", name: "tiny" }, { id: "missing", name: "hộp" },
      { id: "vegetables", name: "Rau củ" }, { id: "meat", name: "Thịt" },
    ]);
    await source.manager.insert(Ingredient, [
      { id: "carrot", name: "Cà rốt", categoryId: "vegetables", baseUnitId: "g" },
      { id: "onion", name: "Hành", categoryId: null, baseUnitId: "kg" },
      { id: "chicken", name: "Gà", categoryId: "meat", baseUnitId: "kg" },
    ]);
    await source.manager.insert(Unit, [
      { id: "carrot-kg", ingredientId: "carrot", unitId: "kg", conversionRate: "1000" },
      { id: "carrot-tiny", ingredientId: "carrot", unitId: "tiny", conversionRate: "0.000001" },
      { id: "deleted-conversion", ingredientId: "carrot", unitId: "missing", conversionRate: "10", deletedAt: new Date("2026-01-01") },
    ]);
    const fridgeTable = source.getRepository(FridgeItem).metadata.tableName;
    for (const [id, household, status, quantity, expiry, deleted] of [
      ["today", "a", "AVAILABLE", 1, dateAt(0), null],
      ["last", "a", "AVAILABLE", 1, dateAt(3), null],
      ["later", "a", "AVAILABLE", 1, dateAt(4), null],
      ["overdue", "a", "AVAILABLE", 1, dateAt(-1), null],
      ["expired-status", "a", "EXPIRED", 0.5, dateAt(-2), null],
      ["unknown", "a", "AVAILABLE", 1, null, null],
      ["other-status", "a", "DISCARDED", 1, null, null],
      ["consumed", "a", "CONSUMED", 0, dateAt(0), null],
      ["deleted", "a", "AVAILABLE", 1, dateAt(0), "2026-01-01"],
      ["other", "b", "AVAILABLE", 1, dateAt(0), null],
    ]) {
      await source.manager.query(`INSERT INTO "${fridgeTable}" (id, "householdId", status, quantity, "expiryDate", "deletedAt") VALUES (?, ?, ?, ?, ?, ?)`,
        [id, household, status, quantity, expiry === null ? null : `${expiry} ${id === "last" ? "23:59:59" : "00:00:00"}`, deleted]);
    }
    const txTable = source.getRepository(InventoryTransaction).metadata.tableName;
    for (const [id, household, ingredientId, type, created, deleted] of [
      ["category-buy", "a", "carrot", "purchase_in", "2026-02-01 00:00:00", null],
      ["category-cook", "a", "carrot", "cook_out", "2026-02-01 23:59:59", null],
      ["category-waste", "a", "onion", "waste", "2026-02-01 12:00:00", null],
      ["category-meat", "a", "chicken", "purchase_in", "2026-02-01 12:00:00", null],
      ["category-other", "b", "chicken", "purchase_in", "2026-02-01 12:00:00", null],
      ["category-deleted", "a", "chicken", "purchase_in", "2026-02-01 12:00:00", "2026-02-02"],
      ["category-outside", "a", "chicken", "purchase_in", "2026-02-02 00:00:00", null],
    ]) {
      await source.manager.query(`INSERT INTO "${txTable}" (id, "householdId", "ingredientId", "unitId", "transactionType", "wasteReason", "quantityDelta", "valueDelta", "createdAt", "deletedAt") VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [id, household, ingredientId, "kg", type, type === "waste" ? "spoiled" : null, type === "purchase_in" ? 1 : -1, null, created, deleted]);
    }

    for (const row of [
      ["buy", "a", "purchase_in", null, 1, 12.34, "kg", "2026-01-01 00:00:00", null],
      ["missing", "a", "purchase_in", null, 1, null, "kg", "2026-01-03 23:59:59", null],
      ["zero", "a", "purchase_in", null, 1, 0, "kg", "2026-01-03 10:00:00", null],
      ["cook1", "a", "cook_out", null, -1.2, -2, "kg", "2026-01-02 10:00:00", null],
      ["cook2", "a", "cook_out", null, -2.3, -3, "kg", "2026-01-03 11:00:00", null],
      ["cookg", "a", "cook_out", null, -200, null, "g", "2026-01-03 12:00:00", null],
      ["waste1", "a", "waste", "expired", -0.5, null, "kg", "2026-01-03 12:00:00", null],
      ["waste2", "a", "waste", "spoiled", -0.25, null, "kg", "2026-01-03 13:00:00", null],
      ["adjust", "a", "manual_adjust", null, 2, null, "kg", "2026-01-02 12:00:00", null],
      ["other-adjust", "b", "manual_adjust", null, 1, null, "kg", "2026-01-02 12:00:00", null],
      ["deleted-adjust", "a", "manual_adjust", null, 1, null, "kg", "2026-01-02 12:00:00", "2026-01-03"],
      ["outside", "a", "purchase_in", null, 1, 800, "kg", "2026-01-04 00:00:00", null],
      ["before", "a", "purchase_in", null, 1, 900, "kg", "2025-12-31 23:59:59", null],
      ["other", "b", "purchase_in", null, 1, 1000, "kg", "2026-01-02 10:00:00", null],
      ["deleted", "a", "purchase_in", null, 1, 500, "kg", "2026-01-02 10:00:00", "2026-01-03"],
    ]) {
      const [id, householdId, type, reason, quantity, value, unit, created, deleted] = row;
      await source.manager.query(`INSERT INTO "${txTable}" (id, "householdId", "ingredientId", "unitId", "transactionType", "wasteReason", "quantityDelta", "valueDelta", "createdAt", "deletedAt") VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [id, householdId, "carrot", unit, type, reason, quantity, value, created, deleted]);
    }
    await source.manager.insert(MealPlan, [
      { id: "plan-a", householdId: "a" }, { id: "plan-b", householdId: "b" },
      { id: "deleted-plan", householdId: "a", deletedAt: new Date("2026-01-01") },
    ]);
    await source.manager.insert(MealPlanItem, [
      { id: "p1", mealPlanId: "plan-a", date: "2026-01-01", mealType: "lunch" },
      { id: "p2", mealPlanId: "plan-a", date: "2026-01-01", mealType: "lunch" },
      { id: "p3", mealPlanId: "plan-a", date: "2026-01-03", mealType: "dinner" },
      { id: "p4", mealPlanId: "plan-a", date: "2026-01-04", mealType: "lunch" },
      { id: "p5", mealPlanId: "plan-b", date: "2026-01-01", mealType: "lunch" },
      { id: "p6", mealPlanId: "deleted-plan", date: "2026-01-01", mealType: "lunch" },
      { id: "p7", mealPlanId: "plan-a", date: "2026-01-02", mealType: "lunch", deletedAt: new Date("2026-01-03") },
    ]);
    Object.assign(DatabaseConfig, {
      transaction: (_isolation: string, callback: (manager: EntityManager) => Promise<unknown>) => source.transaction(callback),
    });
  });

  beforeEach(() => {
    jest.mocked(getShoppingHouseholdId).mockImplementation(async (_manager, userId) => {
      if (userId === "none") throw new ForbiddenError("Không thuộc gia đình");
      if (userId === "user-b") return "b";
      return userId === "user-c" ? "c" : "a";
    });
  });

  afterAll(async () => {
    if (source?.isInitialized) await source.destroy();
  });

  it("aggregates only the household and inclusive dates, keeping units and missing costs separate", async () => {
    const report = await service.getOverview("user-a", { fromDate: "2026-01-01", toDate: "2026-01-03" });
    const { fridge } = await service.getInventory("user-a");
    expect(fridge).toEqual({
      totalBatches: 7, availableBatches: 5, expiredStatusBatches: 1, otherStatusBatches: 1,
      expiringSoonBatches: 2, overdueBatches: 2,
      withoutExpiryBatches: 2, expiryDays: 3, asOfDate: today, timezone: "Asia/Ho_Chi_Minh",
    });
    expect(report.purchase).toEqual({ events: 3, recordedValue: "12.34", missingValueEvents: 1, zeroValueEvents: 1 });
    expect(report.consumption.events).toBe(3);
    expect(report.consumption.quantities).toEqual([
      { ingredientId: "carrot", ingredientName: "Cà rốt", unitId: "g", unitName: "g", quantity: "200.00" },
      { ingredientId: "carrot", ingredientName: "Cà rốt", unitId: "kg", unitName: "kg", quantity: "3.50" },
    ]);
    expect(report.consumption.convertedQuantities).toEqual([
      { ingredientId: "carrot", ingredientName: "Cà rốt", unitId: "g", unitName: "g", quantity: "3700" },
    ]);
    expect(report.consumption.unconvertedQuantities).toEqual([]);
    expect(report.waste).toMatchObject({
      events: 2,
      quantities: [{ ingredientId: "carrot", unitId: "kg", quantity: "0.75" }],
      reasons: expect.arrayContaining([{ reason: "expired", events: 1 }, { reason: "spoiled", events: 1 }]),
    });
    expect(report.daily.map((day) => day.date)).toEqual(["2026-01-01", "2026-01-02", "2026-01-03"]);
    expect(report.daily[2]).toEqual({ date: "2026-01-03", purchaseEvents: 2, consumptionEvents: 2, wasteEvents: 2 });
    expect(report.mealPlan).toEqual({ plannedItems: 3, plannedMeals: 2 });
  });

  it("isolates another household and rejects missing membership", async () => {
    const report = await service.getOverview("user-b", { fromDate: "2026-01-01", toDate: "2026-01-03" });
    expect(report.purchase).toMatchObject({ events: 1, recordedValue: "1000.00" });
    expect(report.mealPlan).toEqual({ plannedItems: 1, plannedMeals: 1 });
    expect((await service.getInventory("user-b")).fridge.availableBatches).toBe(1);
    await expect(service.getOverview("none", {})).rejects.toMatchObject({ statusCode: 403 });
    await expect(service.getInventory("none")).rejects.toMatchObject({ statusCode: 403 });
    await expect(service.getSpending("none", {})).rejects.toMatchObject({ statusCode: 403 });
  });

  it("reports household movements within inclusive dates while keeping the current inventory snapshot", async () => {
    const report = await service.getInventory("user-a", { fromDate: "2026-01-01", toDate: "2026-01-03" });
    expect(report.period).toEqual({ fromDate: "2026-01-01", toDate: "2026-01-03", timezone: "Asia/Ho_Chi_Minh" });
    expect(report.consumptionQuantities).toEqual([
      { ingredientId: "carrot", ingredientName: "Cà rốt", unitId: "g", unitName: "g", quantity: "3700" },
    ]);
    expect(report.unconvertedConsumptionQuantities).toEqual([]);
    expect(report.movements).toEqual({
      purchaseEvents: 3, consumptionEvents: 3, wasteEvents: 2, adjustmentEvents: 1,
      daily: [
        { date: "2026-01-01", purchaseEvents: 1, consumptionEvents: 0, wasteEvents: 0, adjustmentEvents: 0 },
        { date: "2026-01-02", purchaseEvents: 0, consumptionEvents: 1, wasteEvents: 0, adjustmentEvents: 1 },
        { date: "2026-01-03", purchaseEvents: 2, consumptionEvents: 2, wasteEvents: 2, adjustmentEvents: 0 },
      ],
    });
    const later = await service.getInventory("user-a", { fromDate: "2026-01-04", toDate: "2026-01-04" });
    expect(later.fridge).toEqual(report.fridge);
    expect(later.consumptionQuantities).toEqual([]);
    expect(later.movements).toMatchObject({ purchaseEvents: 1, adjustmentEvents: 0 });
    const other = await service.getInventory("user-b", { fromDate: "2026-01-01", toDate: "2026-01-03" });
    expect(other.movements).toMatchObject({ purchaseEvents: 1, consumptionEvents: 0, wasteEvents: 0, adjustmentEvents: 1 });
    expect(other.consumptionQuantities).toEqual([]);
    const empty = await service.getInventory("user-c", { fromDate: "2026-01-01", toDate: "2026-01-03" });
    expect(empty.movements).toEqual({ purchaseEvents: 0, consumptionEvents: 0, wasteEvents: 0, adjustmentEvents: 0, daily: [] });
    expect(empty.consumptionQuantities).toEqual([]);
  });

  it("converts consumption per ingredient with current rates and preserves unconvertible amounts", async () => {
    const txTable = source.getRepository(InventoryTransaction).metadata.tableName;
    const rows = [
      ["detail-first", "a", "onion", "kg", "cook_out", -1, "2026-03-01 00:00:00", null],
      ["detail-last", "a", "onion", "kg", "cook_out", -0.5, "2026-03-02 23:59:59", null],
      ["detail-carrot", "a", "carrot", "kg", "cook_out", -1, "2026-03-02 12:00:00", null],
      ["detail-carrot-g", "a", "carrot", "g", "cook_out", -375, "2026-03-02 12:00:00", null],
      ["detail-tiny", "a", "carrot", "tiny", "cook_out", -0.01, "2026-03-02 12:00:00", null],
      ["detail-unconverted", "a", "carrot", "missing", "cook_out", -5, "2026-03-02 12:00:00", null],
      ["detail-waste", "a", "onion", "kg", "waste", -10, "2026-03-01 12:00:00", null],
      ["detail-other", "b", "onion", "kg", "cook_out", -20, "2026-03-01 12:00:00", null],
      ["detail-deleted", "a", "onion", "kg", "cook_out", -30, "2026-03-01 12:00:00", "2026-03-02"],
      ["detail-before", "a", "onion", "kg", "cook_out", -40, "2026-02-28 23:59:59", null],
      ["detail-after", "a", "onion", "kg", "cook_out", -50, "2026-03-03 00:00:00", null],
    ];
    try {
      for (const [id, household, ingredient, unit, type, quantity, created, deleted] of rows) {
        await source.manager.query(
          `INSERT INTO "${txTable}" (id, "householdId", "ingredientId", "unitId", "transactionType", "wasteReason", "quantityDelta", "createdAt", "deletedAt") VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
          [id, household, ingredient, unit, type, type === "waste" ? "spoiled" : null, quantity, created, deleted],
        );
      }
      const report = await service.getInventory("user-a", { fromDate: "2026-03-01", toDate: "2026-03-02" });
      expect(report.consumptionQuantities).toEqual([
        { ingredientId: "carrot", ingredientName: "Cà rốt", unitId: "g", unitName: "g", quantity: "1375.00000001" },
        { ingredientId: "onion", ingredientName: "Hành", unitId: "kg", unitName: "kg", quantity: "1.5" },
      ]);
      expect(report.unconvertedConsumptionQuantities).toEqual([
        { ingredientId: "carrot", ingredientName: "Cà rốt", unitId: "missing", unitName: "hộp", quantity: "5.00" },
      ]);
      const overview = await service.getOverview("user-a", { fromDate: "2026-03-01", toDate: "2026-03-02" });
      expect(overview.consumption.convertedQuantities).toEqual(report.consumptionQuantities);
      expect(overview.consumption.unconvertedQuantities).toEqual(report.unconvertedConsumptionQuantities);
      const other = await service.getInventory("user-b", { fromDate: "2026-03-01", toDate: "2026-03-02" });
      expect(other.consumptionQuantities).toEqual([
        { ingredientId: "onion", ingredientName: "Hành", unitId: "kg", unitName: "kg", quantity: "20" },
      ]);
      await source.manager.update(Unit, "carrot-kg", { conversionRate: "500" });
      const updated = await service.getInventory("user-a", { fromDate: "2026-03-01", toDate: "2026-03-02" });
      expect(updated.consumptionQuantities[0].quantity).toBe("875.00000001");
      const updatedOverview = await service.getOverview("user-a", { fromDate: "2026-03-01", toDate: "2026-03-02" });
      expect(updatedOverview.consumption.convertedQuantities[0].quantity).toBe("875.00000001");
    } finally {
      await source.manager.update(Unit, "carrot-kg", { conversionRate: "1000" });
      for (const [id] of rows) {
        await source.manager.query(`DELETE FROM "${txTable}" WHERE id = ?`, [id]);
      }
    }
  });

  it("returns empty aggregates for a household without data", async () => {
    const report = await service.getOverview("user-c", { fromDate: "2026-01-01", toDate: "2026-01-03" });
    expect((await service.getInventory("user-c")).fridge).toMatchObject({
      totalBatches: 0, availableBatches: 0, expiredStatusBatches: 0,
      otherStatusBatches: 0, expiringSoonBatches: 0, overdueBatches: 0, withoutExpiryBatches: 0,
    });
    expect(report.consumption).toEqual({ events: 0, quantities: [], convertedQuantities: [], unconvertedQuantities: [] });
    expect(report.waste).toEqual({ events: 0, quantities: [], reasons: [] });
    expect(report.purchase).toEqual({ events: 0, recordedValue: "0.00", missingValueEvents: 0, zeroValueEvents: 0 });
    expect(report.daily).toEqual([]);
    expect(report.categories).toEqual([]);
    expect(report.mealPlan).toEqual({ plannedItems: 0, plannedMeals: 0 });
  });

  it("groups transactions by current category, including uncategorized, within the household and date range", async () => {
    const report = await service.getOverview("user-a", { fromDate: "2026-02-01", toDate: "2026-02-01" });
    expect(report.categories).toEqual(expect.arrayContaining([
      { categoryId: "vegetables", categoryName: "Rau củ", purchaseEvents: 1, consumptionEvents: 1, wasteEvents: 0 },
      { categoryId: "meat", categoryName: "Thịt", purchaseEvents: 1, consumptionEvents: 0, wasteEvents: 0 },
      { categoryId: null, categoryName: null, purchaseEvents: 0, consumptionEvents: 0, wasteEvents: 1 },
    ]));
    expect(report.categories).toHaveLength(3);
    await source.manager.update(Ingredient, "carrot", { categoryId: "meat" });
    try {
      const updated = await service.getOverview("user-a", { fromDate: "2026-02-01", toDate: "2026-02-01" });
      expect(updated.categories).toEqual(expect.arrayContaining([
        { categoryId: "meat", categoryName: "Thịt", purchaseEvents: 2, consumptionEvents: 1, wasteEvents: 0 },
      ]));
      expect(updated.categories).toHaveLength(2);
    } finally {
      await source.manager.update(Ingredient, "carrot", { categoryId: "vegetables" });
    }
  });

  it("defaults to 30 Vietnam calendar days and validates both inclusive bounds", async () => {
    const report = await service.getOverview("user-a", {});
    expect(report.period).toEqual({ fromDate: dateAt(-29), toDate: today, timezone: "Asia/Ho_Chi_Minh" });
    expect((await service.getInventory("user-a")).period).toEqual(report.period);
    expect(report.purchase).toEqual({ events: 0, recordedValue: "0.00", missingValueEvents: 0, zeroValueEvents: 0 });
    expect(report.daily).toEqual([]);
    expect(report.mealPlan).toEqual({ plannedItems: 0, plannedMeals: 0 });
    expect(ReportQuerySchema.safeParse({ fromDate: "2026-01-03", toDate: "2026-01-03" }).success).toBe(true);
    expect(ReportQuerySchema.safeParse({ fromDate: "2026-02-30", toDate: "2026-03-01" }).success).toBe(false);
    expect(ReportQuerySchema.safeParse({ fromDate: "2026-01-04", toDate: "2026-01-03" }).success).toBe(false);
    expect(ReportQuerySchema.safeParse({ fromDate: "2026-01-03" }).success).toBe(false);
  });

  it("uses the Vietnam calendar date at a UTC day boundary", async () => {
    jest.useFakeTimers({
      now: new Date("2026-01-03T17:00:00.000Z"),
      doNotFake: ["setTimeout", "clearTimeout", "setInterval", "clearInterval", "setImmediate", "clearImmediate", "nextTick"],
    });
    try {
      const report = await service.getOverview("user-c", {});
      expect(report.period).toEqual({ fromDate: "2025-12-06", toDate: "2026-01-04", timezone: "Asia/Ho_Chi_Minh" });
      expect((await service.getInventory("user-c")).fridge.asOfDate).toBe("2026-01-04");
    } finally {
      jest.useRealTimers();
    }
  });

  it("reports invalid withdrawal data rather than silently treating it as consumption", async () => {
    const txTable = source.getRepository(InventoryTransaction).metadata.tableName;
    await source.manager.query(
      `INSERT INTO "${txTable}" (id, "householdId", "ingredientId", "unitId", "transactionType", "quantityDelta", "createdAt") VALUES (?, ?, ?, ?, ?, ?, ?)`,
      ["invalid", "a", "carrot", "kg", "cook_out", 2, "2026-05-01 10:00:00"],
    );
    await expect(service.getOverview("user-a", { fromDate: "2026-05-01", toDate: "2026-05-01" }))
      .rejects.toThrow("xuất kho");
    await expect(service.getInventory("user-a", { fromDate: "2026-05-01", toDate: "2026-05-01" }))
      .rejects.toThrow("xuất kho");
  });

  it("reports recorded amounts and suppresses growth when pricing is incomplete", async () => {
    const report = await service.getSpending("user-a", { fromDate: "2026-01-01", toDate: "2026-01-03" });
    expect(report.previousPeriod).toEqual({ fromDate: "2025-12-29", toDate: "2025-12-31", timezone: "Asia/Ho_Chi_Minh" });
    expect(report.purchase).toEqual({ events: 3, recordedValue: "12.34", missingValueEvents: 1, zeroValueEvents: 1 });
    expect(report.consumption).toEqual({ events: 3, recordedValue: "5.00", missingValueEvents: 1, zeroValueEvents: 0 });
    expect(report.waste).toEqual({ events: 2, recordedValue: "0.00", missingValueEvents: 2, zeroValueEvents: 0 });
    expect(report.purchaseGrowthPercent).toBeNull();
    expect(report.categories).toHaveLength(1);
    expect(report.categories[0]).toMatchObject({ categoryId: "vegetables", purchase: report.purchase });
  });

  it("calculates growth only when the previous period has a nonzero recorded value", async () => {
    const growth = await service.getSpending("user-a", { fromDate: "2026-01-01", toDate: "2026-01-01" });
    expect(growth.purchaseGrowthPercent).toBe("-98.63");
    const noPreviousPurchase = await service.getSpending("user-a", { fromDate: "2026-01-04", toDate: "2026-01-04" });
    expect(noPreviousPurchase.purchaseGrowthPercent).toBeNull();
    const empty = await service.getSpending("user-c", { fromDate: "2026-01-01", toDate: "2026-01-01" });
    expect(empty.purchaseGrowthPercent).toBeNull();
  });
});
