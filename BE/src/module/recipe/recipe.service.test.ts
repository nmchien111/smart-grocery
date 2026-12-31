import "reflect-metadata";
import { beforeEach, describe, expect, it, jest } from "@jest/globals";
import { EntityManager } from "typeorm";
import { Recipe } from "@/database/models/Recipe";
import { RecipeIngredient } from "@/database/models/RecipeIngredient";
import { validateIngredientUnit } from "@/module/ingredient/ingredient-unit.validation";
import { RecipeRepository } from "./recipe.repository";
import { RecipeService } from "./recipe.service";

jest.mock("@/shared/base/BaseService", () => ({
  BaseService: class {
    async create(data: object) { return { ...data, id: "recipe-1" }; }
    async update(id: string, data: object) { return { ...data, id }; }
  },
}));
jest.mock("@/module/ingredient/ingredient-unit.validation", () => ({
  validateIngredientUnit: jest.fn(),
}));

describe("recipe ingredient operations", () => {
  const existing = Object.assign(new RecipeIngredient(), {
    id: "item-1", recipeId: "recipe-1", ingredientId: "ingredient-1", unitId: "unit-1", quantity: 1, note: null,
  });
  const repository = { findById: jest.fn<(id: string, deleted: boolean, manager: EntityManager) => Promise<object>>() };
  const manager = {
    findOne: jest.fn<() => Promise<object | null>>(),
    find: jest.fn<() => Promise<RecipeIngredient[]>>(),
    count: jest.fn<() => Promise<number>>(),
    softDelete: jest.fn<() => Promise<void>>(),
    update: jest.fn<() => Promise<void>>(),
    save: jest.fn<(_entity: unknown, value: object) => Promise<object>>(async (entity, value) =>
      entity === Recipe ? { ...value, id: "recipe-1" } : value,
    ),
    create: (_entity: unknown, value: object) => value,
  } as unknown as EntityManager;
  const service = new RecipeService(repository as unknown as RecipeRepository);
  const validate = jest.mocked(validateIngredientUnit);

  beforeEach(() => {
    jest.clearAllMocks();
    validate.mockResolvedValue(undefined);
    jest.mocked(manager.findOne).mockResolvedValue({ id: "recipe-1" } as Recipe);
    jest.mocked(manager.find).mockResolvedValue([existing]);
    jest.mocked(manager.count).mockResolvedValue(1);
    repository.findById.mockResolvedValue({ id: "recipe-1", ingredients: [existing] });
  });

  it("creates ingredient rows using the same manager", async () => {
    jest.mocked(manager.find).mockResolvedValue([]);
    await service.create({
      name: "Món",
      ingredients: [{ ingredientId: "ingredient-1", unitId: "unit-1", quantity: 2 }],
    }, manager);
    expect(validate).toHaveBeenCalledWith(manager, "ingredient-1", "unit-1");
    expect(manager.save).toHaveBeenCalledWith(RecipeIngredient, expect.objectContaining({
      recipeId: "recipe-1", ingredientId: "ingredient-1", unitId: "unit-1", quantity: 2,
    }));
    expect(repository.findById).toHaveBeenCalledWith("recipe-1", false, manager);
  });

  it("rejects an invalid ingredient unit before saving", async () => {
    validate.mockRejectedValue(new Error("Đơn vị không hợp lệ"));
    await expect(service.create({ ingredients: [{ ingredientId: "ingredient-1", unitId: "bad", quantity: 1 }] }, manager))
      .rejects.toThrow("Đơn vị không hợp lệ");
    expect(manager.save).not.toHaveBeenCalled();
  });

  it("updates existing rows and soft-deletes removed rows", async () => {
    const removed = Object.assign(new RecipeIngredient(), { ...existing, id: "item-2" });
    jest.mocked(manager.find).mockResolvedValue([existing, removed]);
    await service.update("recipe-1", {
      ingredients: [Object.assign(new RecipeIngredient(), { ...existing, quantity: 2 })],
    }, manager);
    expect(manager.softDelete).toHaveBeenCalledWith(RecipeIngredient, "item-2");
    expect(manager.update).toHaveBeenCalledWith(RecipeIngredient, "item-1", expect.objectContaining({ quantity: 2 }));
  });

  it("persists optional flags when creating and editing ingredient rows", async () => {
    jest.mocked(manager.find).mockResolvedValueOnce([]);
    await service.create({
      name: "Món",
      ingredients: [{ ingredientId: "ingredient-1", unitId: "unit-1", quantity: 2, isOptional: true }],
    }, manager);
    expect(manager.save).toHaveBeenCalledWith(RecipeIngredient, expect.objectContaining({ isOptional: true }));
    await service.update("recipe-1", {
      ingredients: [Object.assign(new RecipeIngredient(), existing, { isOptional: true })],
    }, manager);
    expect(manager.update).toHaveBeenCalledWith(RecipeIngredient, "item-1", expect.objectContaining({ isOptional: true }));
  });

  it("rejects IDs belonging to another recipe without modifying ingredient rows", async () => {
    await expect(service.update("recipe-1", {
      ingredients: [Object.assign(new RecipeIngredient(), { ...existing, id: "foreign" })],
    }, manager)).rejects.toThrow("không thuộc công thức");
    expect(manager.softDelete).not.toHaveBeenCalled();
    expect(manager.update).not.toHaveBeenCalled();
  });

  it("preserves ingredients when omitted and rejects legacy recipes with none", async () => {
    await service.update("recipe-1", { name: "Mới" }, manager);
    expect(manager.softDelete).not.toHaveBeenCalled();
    expect(manager.save).not.toHaveBeenCalled();
    jest.mocked(manager.count).mockResolvedValue(0);
    await expect(service.update("recipe-1", { name: "Mới" }, manager)).rejects.toThrow("ít nhất một nguyên liệu");
  });
});
