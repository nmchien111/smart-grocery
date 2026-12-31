import Decimal from "decimal.js";
import { describe, expect, it } from "@jest/globals";
import { Recipe } from "@/database/models/Recipe";
import { allocateRecipe, copyInventory, Inventory } from "./mealPlanAi.inventory";

const recipe = {
  servings: 2,
  ingredients: [{
    id: "line", ingredientId: "egg", unitId: "piece", quantity: 3,
    ingredient: { name: "Trứng", baseUnitId: "piece" },
    unit: { name: "quả" },
  }],
} as Recipe;

function inventory(): Inventory {
  return {
    lots: [
      { ingredientId: "egg", unitId: "box", quantity: new Decimal(6), expiryDate: "2026-12-28" },
      { ingredientId: "egg", unitId: "piece", quantity: new Decimal(2), expiryDate: null },
    ],
    rates: new Map([["egg:piece", new Decimal(1)], ["egg:box", new Decimal(6)]]),
    blockedIngredients: new Set(),
    blockedAll: false,
  };
}

describe("meal plan inventory estimation", () => {
  it("converts units, scales portions and allocates stock only once across meals", () => {
    const stock = inventory();
    expect(allocateRecipe(recipe, 2, "2026-12-28", stock)[0]).toMatchObject({
      required: "3", available: "3", missing: "0", status: "enough",
    });
    expect(allocateRecipe(recipe, 4, "2026-12-29", stock)[0]).toMatchObject({
      required: "6", available: "2", missing: "4", status: "missing", usedWithoutExpiry: true,
    });
    expect(allocateRecipe(recipe, 2, "2026-12-29", stock)[0]).toMatchObject({
      available: "0", missing: "3", status: "missing",
    });
  });

  it("marks missing conversions unknown without claiming a shortage", () => {
    const stock = inventory();
    stock.rates.delete("egg:box");
    const entry = allocateRecipe(recipe, 2, "2026-12-28", stock)[0];
    expect(entry).toMatchObject({ required: "3", available: "2", missing: null, status: "unknown", usedWithoutExpiry: true });
  });

  it("blocks later claims when a prior recipe quantity cannot be determined", () => {
    const stock = inventory();
    const invalid = { ...recipe, ingredients: [{ ...recipe.ingredients![0], unitId: null }] } as Recipe;
    expect(allocateRecipe(invalid, 2, "2026-12-28", stock)[0].status).toBe("unknown");
    expect(allocateRecipe(recipe, 2, "2026-12-28", stock)[0].status).toBe("unknown");
  });

  it("does not claim later stock is available when an earlier recipe has no ingredients", () => {
    const stock = inventory();
    allocateRecipe(Object.assign(new Recipe(), recipe, { ingredients: [] }), 2, "2026-12-28", stock);
    expect(allocateRecipe(recipe, 2, "2026-12-28", stock)[0].status).toBe("unknown");
  });

  it("does not consume stock when comparing different candidate recipes", () => {
    const stock = inventory();
    allocateRecipe(recipe, 2, "2026-12-28", copyInventory(stock));
    expect(allocateRecipe(recipe, 2, "2026-12-28", copyInventory(stock))[0].available).toBe("3");
  });
});
