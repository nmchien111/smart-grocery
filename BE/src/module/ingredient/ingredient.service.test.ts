import "reflect-metadata";
import { beforeEach, describe, expect, it, jest } from "@jest/globals";
import { EntityManager } from "typeorm";
import { Attribute } from "@/database/models/Attribute";
import { Ingredient } from "@/database/models/Ingredient";
import { Unit } from "@/database/models/Unit";
import { FridgeItem } from "@/database/models/FridgeItem";
import { ShoppingListItem } from "@/database/models/ShoppingListItem";
import { RecipeIngredient } from "@/database/models/RecipeIngredient";
import { IngredientRepository } from "./ingredient.repository";
import { IngredientService } from "./ingredient.service";

jest.mock("@/shared/base/BaseService", () => ({
  BaseService: class {
    async create(data: object) { return { ...data, id: "ingredient" }; }
    async update(id: string, data: object) { return { ...data, id }; }
  },
}));

describe("IngredientService conversions", () => {
  const baseUnitId = "base";
  const unitId = "unit";
  const ingredient = { id: "ingredient", baseUnitId };
  const oldUnit = { id: "conversion", ingredientId: ingredient.id, unitId, conversionRate: "10.000000" };
  const repository = { findById: jest.fn<() => Promise<object>>() };
  const find = jest.fn<(entity: unknown, options: { where: { id?: { value: string[] } } }) => Promise<object[]>>();
  const query = jest.fn<(sql: string, args?: unknown[]) => Promise<object[]>>();
  const save = jest.fn<(entity: unknown, data: object) => Promise<object>>(async (_, data) => data);
  const update = jest.fn<(entity: unknown, id: string, value: object) => Promise<void>>(async () => undefined);
  const softDelete = jest.fn<() => Promise<void>>(async () => undefined);
  const findOne = jest.fn<(entity: unknown) => Promise<object | null>>();
  const manager = {
    findOne,
    find,
    query,
    save,
    update,
    softDelete,
    create: (_entity: unknown, data: object) => data,
  } as unknown as EntityManager;
  const service = new IngredientService(repository as unknown as IngredientRepository);

  beforeEach(() => {
    jest.clearAllMocks();
    findOne.mockImplementation(async (entity) =>
      entity === FridgeItem || entity === ShoppingListItem || entity === RecipeIngredient ? null : ingredient,
    );
    repository.findById.mockResolvedValue(ingredient);
    find.mockImplementation(async (entity, options) => {
      if (entity === Attribute) {
        return [{ id: baseUnitId, name: "quả" }, { id: unitId, name: "vỉ" }]
          .filter((attribute) => options.where.id?.value.includes(attribute.id));
      }
      if (entity === Unit) return [oldUnit];
      throw new Error("Unexpected entity");
    });
    query.mockResolvedValue([
      { schema_name: "public", table_name: "fridge_items", column_name: "unitId", column_count: 1 },
    ]);
  });

  it("creates ingredient-specific conversions with the transaction manager", async () => {
    find.mockImplementation(async (entity, options) => {
      if (entity === Unit) return [];
      if (entity === Attribute) {
        return [{ id: baseUnitId, name: "quả" }, { id: unitId, name: "vỉ" }]
          .filter((attribute) => options.where.id?.value.includes(attribute.id));
      }
      throw new Error("Unexpected entity");
    });
    await service.create({
      name: "Trứng",
      baseUnitId,
      units: [{ unitId, conversionRate: "0.5" }],
    }, manager);
    expect(save).toHaveBeenCalledWith(Unit, expect.objectContaining({
      ingredientId: ingredient.id,
      unitId,
      conversionRate: "0.5",
    }));
  });

  it("rejects a conversion belonging to another ingredient", async () => {
    await expect(service.update(ingredient.id, {
      units: [{ id: "foreign", unitId, conversionRate: "10" } as Unit],
    }, manager)).rejects.toMatchObject({ statusCode: 400 });
    expect(update).not.toHaveBeenCalled();
    expect(softDelete).not.toHaveBeenCalled();
  });

  it.each([
    { units: [] },
    { units: [{ id: "conversion", unitId, conversionRate: "12" }] },
  ])(
    "rejects removal or modification of a referenced conversion",
    async ({ units }) => {
      query.mockResolvedValueOnce([
        { schema_name: "public", table_name: "fridge_items", column_name: "unitId", column_count: 1 },
      ]).mockResolvedValueOnce([{ used: true }]);
      await expect(service.update(ingredient.id, { units: units as Unit[] }, manager))
        .rejects.toMatchObject({ statusCode: 409 });
      expect(update).not.toHaveBeenCalled();
      expect(softDelete).not.toHaveBeenCalled();
    },
  );

  it("allows unchanged referenced rates without replacing or deleting the conversion", async () => {
    await service.update(ingredient.id, {
      units: [{ id: "conversion", unitId, conversionRate: "10" } as Unit],
    }, manager);
    expect(query).not.toHaveBeenCalled();
    expect(softDelete).not.toHaveBeenCalled();
  });

  it("rejects changing a conversion used by a recipe", async () => {
    findOne.mockImplementation(async (entity) =>
      entity === RecipeIngredient ? { id: "recipe-item" } : entity === FridgeItem || entity === ShoppingListItem ? null : ingredient,
    );
    await expect(service.update(ingredient.id, {
      units: [{ id: "conversion", unitId, conversionRate: "12" } as Unit],
    }, manager)).rejects.toMatchObject({ statusCode: 409 });
  });

  it("leaves conversions unchanged when units are omitted", async () => {
    await service.update(ingredient.id, { name: "Trứng gà" }, manager);
    expect(update).not.toHaveBeenCalled();
    expect(softDelete).not.toHaveBeenCalled();
  });

  it("allows updating an unused conversion using the same transaction manager", async () => {
    query.mockResolvedValueOnce([
      { schema_name: "public", table_name: "fridge_items", column_name: "unitId", column_count: 1 },
    ]).mockResolvedValueOnce([{ used: false }]);
    await service.update(ingredient.id, {
      units: [{ id: "conversion", unitId, conversionRate: "0.5" } as Unit],
    }, manager);
    expect(update).toHaveBeenCalledWith(Unit, "conversion", {
      unitId,
      conversionRate: "0.5",
    });
  });

  it("rejects deletion of an ingredient referenced by another record", async () => {
    query.mockResolvedValueOnce([
      { schema_name: "public", table_name: "units", column_name: "ingredientId", column_count: 1 },
    ]).mockResolvedValueOnce([{ used: true }]);
    await expect(service.validateBeforeDelete(ingredient, manager)).rejects.toMatchObject({ statusCode: 409 });
  });

  it("rejects using the base unit as a conversion", async () => {
    await expect(service.update(ingredient.id, {
      units: [{ unitId: baseUnitId, conversionRate: "1" } as Unit],
    }, manager)).rejects.toMatchObject({ statusCode: 400 });
  });
});
