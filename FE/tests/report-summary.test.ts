import { strict as assert } from "node:assert";
import { resolve } from "node:path";
import { test } from "node:test";
import dayjs from "dayjs";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { createServer } from "vite";
import { formatReportDecimal, reportMonthRange, reportWeekRange } from "../src/modules/report/reportSummary.util";

test("validates the report response contract", async () => {
  const server = await createServer({ server: { middlewareMode: true }, appType: "custom" });
  try {
    const { reportOverviewSchema, reportInventorySchema, reportSpendingSchema } =
      await server.ssrLoadModule(resolve("src", "modules", "report", "report.model.ts"));
    const purchase = { events: 0, recordedValue: "0.00", missingValueEvents: 0, zeroValueEvents: 0 };
    const overview = {
      period: { fromDate: "2026-12-01", toDate: "2026-12-28", timezone: "Asia/Ho_Chi_Minh" },
      consumption: { events: 0, quantities: [], convertedQuantities: [], unconvertedQuantities: [] },
      waste: { events: 0, quantities: [], reasons: [] },
      purchase,
      categories: [],
      daily: [{ date: "2026-12-01", purchaseEvents: 1, consumptionEvents: 0, wasteEvents: 0 }],
      mealPlan: { plannedItems: 0, plannedMeals: 0 },
    };
    const inventory = {
      period: overview.period,
      consumptionQuantities: [{ ingredientId: "carrot", ingredientName: "Cà rốt", unitId: "kg", unitName: "kg", quantity: "1.25" }],
      unconvertedConsumptionQuantities: [],
      movements: {
        purchaseEvents: 1, consumptionEvents: 0, wasteEvents: 0, adjustmentEvents: 0,
        daily: [{ date: "2026-12-01", purchaseEvents: 1, consumptionEvents: 0, wasteEvents: 0, adjustmentEvents: 0 }],
      },
      fridge: {
        totalBatches: 1, availableBatches: 1, expiredStatusBatches: 0, otherStatusBatches: 0,
        expiringSoonBatches: 1, overdueBatches: 0, withoutExpiryBatches: 0, expiryDays: 3,
        asOfDate: "2026-12-28", timezone: "Asia/Ho_Chi_Minh",
      },
    };
    const spending = {
      period: overview.period,
      previousPeriod: null,
      purchase,
      consumption: purchase,
      waste: purchase,
      purchaseGrowthPercent: null,
      categories: [],
    };
    assert.equal(reportOverviewSchema.safeParse(overview).success, true);
    assert.equal(reportOverviewSchema.safeParse({
      ...overview, consumption: { ...overview.consumption, convertedQuantities: undefined },
    }).success, false);
    assert.equal(reportInventorySchema.safeParse(inventory).success, true);
    assert.equal(reportInventorySchema.safeParse({ ...inventory, movements: undefined }).success, false);
    assert.equal(reportInventorySchema.safeParse({ ...inventory, consumptionQuantities: undefined }).success, false);
    assert.equal(reportInventorySchema.safeParse({ ...inventory, unconvertedConsumptionQuantities: undefined }).success, false);
    assert.equal(reportInventorySchema.safeParse({ ...inventory, consumptionQuantities: [{ ...inventory.consumptionQuantities[0], quantity: -1 }] }).success, false);
    assert.equal(reportSpendingSchema.safeParse(spending).success, true);
    assert.equal(reportOverviewSchema.safeParse({ ...overview, purchase: { ...purchase, recordedValue: null } }).success, false);
    assert.equal(reportOverviewSchema.safeParse({ ...overview, daily: undefined }).success, false);
    assert.equal(reportInventorySchema.safeParse({ ...inventory, fridge: { ...inventory.fridge, totalBatches: -1 } }).success, false);
    assert.equal(reportSpendingSchema.safeParse({ ...spending, purchaseGrowthPercent: "-98.63" }).success, true);
    assert.equal(reportSpendingSchema.safeParse({ ...spending, purchaseGrowthPercent: 5 }).success, false);
    assert.equal(reportOverviewSchema.safeParse({ ...overview, categories: [{
      categoryId: null, categoryName: null, purchaseEvents: -1, consumptionEvents: 0, wasteEvents: 0,
    }] }).success, false);
  } finally {
    await server.close();
  }
});

test("shows converted consumption on overview and removes the detail and daily chart from inventory", async () => {
  const server = await createServer({ server: { middlewareMode: true }, appType: "custom" });
  try {
    const { ReportInventory } = await server.ssrLoadModule(
      resolve("src", "modules", "report", "components", "ReportInventory.tsx"),
    );
    const { ReportOverview } = await server.ssrLoadModule(
      resolve("src", "modules", "report", "components", "ReportOverview.tsx"),
    );
    const period = { fromDate: "2026-12-01", toDate: "2026-12-28", timezone: "Asia/Ho_Chi_Minh" };
    const consumption = {
      events: 2,
      quantities: [],
      convertedQuantities: [
        { ingredientId: "carrot", ingredientName: "Cà rốt", unitId: "g", unitName: "g", quantity: "1375.00000001" },
      ],
      unconvertedQuantities: [
        { ingredientId: "carrot", ingredientName: "Cà rốt", unitId: "box", unitName: "hộp", quantity: "2.00" },
      ],
    };
    const overview = {
      period,
      consumption,
      waste: { events: 0, quantities: [], reasons: [] },
      purchase: { events: 0, recordedValue: "0.00", missingValueEvents: 0, zeroValueEvents: 0 },
      mealPlan: { plannedItems: 0, plannedMeals: 0 },
      categories: [],
      daily: [],
    };
    const inventory = {
      period: { fromDate: "2026-12-01", toDate: "2026-12-28", timezone: "Asia/Ho_Chi_Minh" },
      movements: { purchaseEvents: 0, consumptionEvents: 2, wasteEvents: 0, adjustmentEvents: 0, daily: [] },
      fridge: {
        totalBatches: 0, availableBatches: 0, expiredStatusBatches: 0, otherStatusBatches: 0,
        expiringSoonBatches: 0, overdueBatches: 0, withoutExpiryBatches: 0, expiryDays: 3,
        asOfDate: "2026-12-28", timezone: "Asia/Ho_Chi_Minh",
      },
    };
    const html = renderToStaticMarkup(createElement(ReportOverview, { data: overview }));
    assert.match(html, /Chi tiết tiêu thụ theo nguyên liệu/);
    assert.match(html, /Cà rốt/);
    assert.match(html, /1\.375,00000001/);
    assert.match(html, />g</);
    assert.match(html, /Một số lượng chưa thể quy đổi/);
    assert.match(html, />hộp</);
    assert.match(html, /Biến động theo ngày/);
    assert.match(renderToStaticMarkup(createElement(ReportOverview, {
      data: { ...overview, consumption: { ...consumption, convertedQuantities: [], unconvertedQuantities: [] } },
    })), /Không có dữ liệu/);
    const inventoryHtml = renderToStaticMarkup(createElement(ReportInventory, { data: inventory }));
    assert.doesNotMatch(inventoryHtml, /Chi tiết tiêu thụ theo nguyên liệu|Biến động theo ngày/);
    assert.match(inventoryHtml, /Biến động kho theo khoảng ngày/);
  } finally {
    await server.close();
  }
});

test("formats zero and large decimal amounts without losing precision", () => {
  assert.equal(formatReportDecimal("0.00"), "0");
  assert.equal(formatReportDecimal("123456789012345678.50"), "123.456.789.012.345.678,50");
  assert.equal(formatReportDecimal("12.05"), "12,05");
});

test("renders spending growth and waste ratios from the report contract", async () => {
  const server = await createServer({ server: { middlewareMode: true }, appType: "custom" });
  try {
    const { ReportSpending } = await server.ssrLoadModule(
      resolve("src", "modules", "report", "components", "ReportSpending.tsx"),
    );
    const value = { events: 1, recordedValue: "100.00", missingValueEvents: 0, zeroValueEvents: 0 };
    const data = {
      period: { fromDate: "2026-12-01", toDate: "2026-12-28", timezone: "Asia/Ho_Chi_Minh" },
      previousPeriod: null,
      purchase: value,
      consumption: value,
      waste: { ...value, recordedValue: "12.50" },
      purchaseGrowthPercent: "123456789012345678.50",
      categories: [],
    };
    const render = (percent: string | null) =>
      renderToStaticMarkup(createElement(ReportSpending, { data: { ...data, purchaseGrowthPercent: percent } }));
    assert.match(render(data.purchaseGrowthPercent), /\+123\.456\.789\.012\.345\.678,50/);
    assert.match(render("-12.50"), /-12,50/);
    assert.match(render(null), /Không xác định/);
    assert.match(render("0.00"), /12,50/);
  } finally {
    await server.close();
  }
});

test("uses Vietnam's calendar week at a timezone boundary", () => {
  assert.deepEqual(reportWeekRange(dayjs("2026-12-27T18:00:00Z")), ["2026-12-28", "2027-01-03"]);
  assert.deepEqual(reportMonthRange(0, dayjs("2026-12-31T18:00:00Z")), ["2027-01-01", "2027-01-31"]);
  assert.deepEqual(reportMonthRange(-1, dayjs("2026-12-31T18:00:00Z")), ["2026-12-01", "2026-12-31"]);
});
