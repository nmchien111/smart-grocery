import "reflect-metadata";
import { afterAll, beforeAll, describe, expect, it, jest } from "@jest/globals";
import { DataSource, EntitySchema } from "typeorm";
import DatabaseConfig from "@/config/database";
import { Attribute } from "@/database/models/Attribute";
import { Ingredient } from "@/database/models/Ingredient";
import { Unit } from "@/database/models/Unit";
import { AttributeTypeEnum } from "@/shared/constants/enum";
import { RecipeAiClient } from "./recipeAi.client";
import { RecipeAiService } from "./recipeAi.service";

jest.mock("@/config/database", () => ({ __esModule: true, default: { manager: {} } }));

describe("recipe draft catalog query", () => {
  let source: DataSource;
  beforeAll(async () => {
    const attribute = new EntitySchema<Attribute>({
      name: "DraftAttribute", target: Attribute,
      columns: {
        id: { type: "varchar", primary: true },
        name: { type: "varchar" },
        type: { type: "varchar" },
        deletedAt: { type: "datetime", nullable: true, deleteDate: true },
      },
    });
    const ingredient = new EntitySchema<Ingredient>({
      name: "DraftIngredient", target: Ingredient,
      columns: {
        id: { type: "varchar", primary: true },
        name: { type: "varchar" },
        baseUnitId: { type: "varchar" },
        isVerified: { type: "boolean", default: false },
        deletedAt: { type: "datetime", nullable: true, deleteDate: true },
      },
      relations: {
        baseUnit: { type: "many-to-one", target: "Attribute", joinColumn: { name: "baseUnitId" } },
        units: { type: "one-to-many", target: "Unit", inverseSide: "ingredient" },
      },
    });
    const unit = new EntitySchema<Unit>({
      name: "DraftUnit", target: Unit,
      columns: {
        id: { type: "varchar", primary: true },
        ingredientId: { type: "varchar", nullable: true },
        unitId: { type: "varchar", nullable: true },
        deletedAt: { type: "datetime", nullable: true, deleteDate: true },
      },
      relations: {
        ingredient: { type: "many-to-one", target: "Ingredient", inverseSide: "units", joinColumn: { name: "ingredientId" } },
        unit: { type: "many-to-one", target: "Attribute", joinColumn: { name: "unitId" } },
      },
    });
    source = new DataSource({ type: "sqlite", database: ":memory:", synchronize: true, entities: [attribute, ingredient, unit] });
    await source.initialize();
    await source.getRepository(Attribute).insert([
      { id: "piece", name: "piece", type: AttributeTypeEnum.UNIT },
      { id: "box", name: "box", type: AttributeTypeEnum.UNIT },
    ]);
    await source.getRepository(Ingredient).insert({ id: "egg", name: "Egg", baseUnitId: "piece" });
    await source.getRepository(Unit).insert({ id: "conversion", ingredientId: "egg", unitId: "box" });
    Object.assign(DatabaseConfig.manager, { find: source.manager.find.bind(source.manager) });
  });
  afterAll(async () => {
    if (source?.isInitialized) await source.destroy();
  });

  it("finds matched ingredients and their base and conversion units", async () => {
    const client = {
      generate: async () => [{
        name: "Soup", description: "", instructions: "Cook", prepTimeMinutes: 1, cookTimeMinutes: 1, servings: 1,
        ingredients: [
          { name: "egg", unit: "piece", quantity: 1, note: "" },
          { name: "egg", unit: "box", quantity: 1, note: "" },
          { name: "unknown", unit: "box", quantity: 1, note: "" },
        ],
      }],
    };
    const service = new RecipeAiService(client as RecipeAiClient);
    const [result] = await service.generate({ count: 1, request: "", geminiConsent: true });
    expect(result.ingredients[0]).toMatchObject({ ingredientMatch: { id: "egg" }, unitMatch: { id: "piece" } });
    expect(result.ingredients[1]).toMatchObject({ ingredientMatch: { id: "egg" }, unitMatch: { id: "box" } });
    expect(result.ingredients[2]).toMatchObject({ ingredientMatch: null, unitMatch: null });
  });
});
