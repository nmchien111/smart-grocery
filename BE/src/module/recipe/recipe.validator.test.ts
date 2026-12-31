import { describe, expect, it } from "@jest/globals";
import { CreateRecipeSchema, UpdateRecipeSchema } from "./recipe.validator";

const ingredientId = "123e4567-e89b-42d3-a456-426614174000";
const unitId = "223e4567-e89b-42d3-a456-426614174000";
const itemId = "323e4567-e89b-42d3-a456-426614174000";
const item = { ingredientId, unitId, quantity: 1.25 };
const recipe = { code: "R01", name: "Canh", instructions: "Nấu", servings: 2, ingredients: [item] };

describe("recipe input", () => {
  it("accepts recipe fields and an ingredient with a valid quantity", () => {
    expect(CreateRecipeSchema.parse(recipe)).toMatchObject(recipe);
  });

  it.each([
    { ...recipe, ingredients: [] },
    { ...recipe, ingredients: [{ ...item, unitId: null }] },
    { ...recipe, ingredients: [{ ...item, quantity: 0 }] },
    { ...recipe, ingredients: [{ ...item, quantity: 1.234 }] },
    { ...recipe, ingredients: [{ ...item, quantity: 100000000 }] },
  ])("rejects invalid ingredient input", (input) => {
    expect(CreateRecipeSchema.safeParse(input).success).toBe(false);
  });

  it("allows omitted ingredients on update but rejects empty and duplicate IDs", () => {
    expect(UpdateRecipeSchema.safeParse({ name: "Món mới" }).success).toBe(true);
    expect(UpdateRecipeSchema.safeParse({ ingredients: [] }).success).toBe(false);
    expect(UpdateRecipeSchema.safeParse({ ingredients: [{ ...item, id: itemId }, { ...item, id: itemId }] }).success).toBe(false);
  });
});
