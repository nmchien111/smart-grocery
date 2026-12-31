import "reflect-metadata";
import { afterAll, beforeAll, beforeEach, describe, expect, it, jest } from "@jest/globals";
import { DataSource, EntityManager, EntitySchema } from "typeorm";
import { Recipe } from "@/database/models/Recipe";
import { RecipeIngredient } from "@/database/models/RecipeIngredient";
import { validateIngredientUnit } from "@/module/ingredient/ingredient-unit.validation";
import { RecipeRepository } from "./recipe.repository";
import { RecipeService } from "./recipe.service";

jest.mock("@/config/database", () => ({ __esModule: true, DatabaseConfig: {}, default: {} }));
jest.mock("@/shared/utils/repositoryFactory", () => ({ RepositoryFactory: {} }));
jest.mock("@/module/ingredient/ingredient-unit.validation", () => ({ validateIngredientUnit: jest.fn() }));

const recipeSchema = new EntitySchema<Recipe>({
  name: "Recipe",
  target: Recipe,
  columns: {
    id: { type: "varchar", primary: true, generated: "uuid" },
    code: { type: "varchar" },
    name: { type: "varchar" },
    instructions: { type: "text" },
    updatedAt: { type: "datetime", updateDate: true },
    deletedAt: { type: "datetime", nullable: true, deleteDate: true },
  },
});
const ingredientSchema = new EntitySchema<RecipeIngredient>({
  name: "RecipeIngredient",
  target: RecipeIngredient,
  columns: {
    id: { type: "varchar", primary: true, generated: "uuid" },
    recipeId: { type: "varchar" },
    ingredientId: { type: "varchar" },
    unitId: { type: "varchar", nullable: true },
    quantity: { type: "decimal" },
    note: { type: "text", nullable: true },
    deletedAt: { type: "datetime", nullable: true, deleteDate: true },
  },
});

function withoutSqliteLocks(manager: EntityManager): EntityManager {
  return new Proxy(manager, {
    get(target, property) {
      const value = Reflect.get(target, property);
      if ((property === "findOne" || property === "find") && typeof value === "function") {
        return (entity: unknown, options: object) =>
          Reflect.apply(value, target, [entity, { ...options, lock: undefined }]);
      }
      return typeof value === "function" ? value.bind(target) : value;
    },
  });
}

describe("recipe transaction", () => {
  const database = new DataSource({ type: "sqlite", database: ":memory:", entities: [recipeSchema, ingredientSchema], synchronize: true });
  const repository = {
    findById: (id: string, _deleted: boolean, manager: EntityManager) => manager.findOne(Recipe, { where: { id } }),
  };
  const service = new RecipeService(repository as unknown as RecipeRepository);

  beforeAll(async () => { await database.initialize(); });
  afterAll(async () => { await database.destroy(); });
  beforeEach(async () => {
    await database.getRepository(RecipeIngredient).clear();
    await database.getRepository(Recipe).clear();
    jest.mocked(validateIngredientUnit).mockResolvedValue(undefined);
  });

  it("rolls back the recipe update when an ingredient ID belongs to another recipe", async () => {
    const recipe = await database.manager.save(Recipe, { code: "R01", name: "Trước", instructions: "Nấu" });
    const item = await database.manager.save(RecipeIngredient, {
      recipeId: recipe.id, ingredientId: "ingredient", unitId: "unit", quantity: 1,
    });
    await expect(database.transaction(async (manager) => service.update(recipe.id, {
      name: "Sau",
      ingredients: [Object.assign(new RecipeIngredient(), {
        id: "foreign", ingredientId: "ingredient", unitId: "unit", quantity: 2,
      })],
    }, withoutSqliteLocks(manager)))).rejects.toThrow("không thuộc công thức");

    expect((await database.manager.findOneByOrFail(Recipe, { id: recipe.id })).name).toBe("Trước");
    expect((await database.manager.findOneByOrFail(RecipeIngredient, { id: item.id })).quantity).toBe(1);
  });

  it("saves a recipe and its ingredient in the same transaction", async () => {
    const created = await database.transaction(async (manager) => service.create({
      code: "R02", name: "Canh", instructions: "Nấu",
      ingredients: [{ ingredientId: "ingredient", unitId: "unit", quantity: 2 }],
    }, withoutSqliteLocks(manager)));
    expect(await database.manager.findOneBy(Recipe, { id: created.id })).not.toBeNull();
    expect(await database.manager.findOneBy(RecipeIngredient, { recipeId: created.id }))
      .toMatchObject({ ingredientId: "ingredient", unitId: "unit", quantity: 2 });
  });
});
