import { describe, expect, it } from "@jest/globals";
import {
  CreateIngredientSchema,
  UpdateIngredientSchema,
} from "./ingredient.validator";

const baseUnitId = "9bce3a2a-a490-4bdb-93dc-9bb4a24e16a2";
const unitId = "9bce3a2a-a490-4bdb-93dc-9bb4a24e16a3";

describe("Ingredient unit validation", () => {
  it("preserves baseUnitId when creating an ingredient", () => {
    const result = CreateIngredientSchema.safeParse({
      name: "Gạo",
      baseUnitId,
    });

    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.baseUnitId).toBe(baseUnitId);
    }
  });

  it("preserves baseUnitId when updating an ingredient", () => {
    const result = UpdateIngredientSchema.safeParse({ baseUnitId });

    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.baseUnitId).toBe(baseUnitId);
    }
  });

  it("accepts and preserves fractional conversion rates", () => {
    const result = CreateIngredientSchema.parse({
      name: "Gạo",
      baseUnitId,
      units: [{ unitId, conversionRate: "0.001" }],
    });
    expect(result.units).toEqual([{ unitId, conversionRate: "0.001" }]);
  });

  it.each(["0", "-1", "0.0000001", "1e3"])("rejects invalid rate %s", (conversionRate) => {
    expect(UpdateIngredientSchema.safeParse({ units: [{ unitId, conversionRate }] }).success).toBe(false);
  });

  it("rejects duplicate conversion units", () => {
    expect(UpdateIngredientSchema.safeParse({
      units: [{ unitId, conversionRate: "1" }, { unitId, conversionRate: "2" }],
    }).success).toBe(false);
  });
});
