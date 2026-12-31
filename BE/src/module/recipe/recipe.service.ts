import { inject, injectable } from "inversify";
import { Request } from "express";
import { DeepPartial, EntityManager } from "typeorm";
import { Recipe } from "@/database/models/Recipe";
import { RecipeIngredient } from "@/database/models/RecipeIngredient";
import { validateIngredientUnit } from "@/module/ingredient/ingredient-unit.validation";
import { BaseService } from "@/shared/base/BaseService";
import { withTransaction } from "@/shared/base/TransactionManager";
import { ValidationError } from "@/shared/types/errors";
import { RecipeRepository } from "./recipe.repository";
import { RECIPE_TYPES } from "./recipe.types";

@injectable()
export class RecipeService extends BaseService<Recipe> {
  protected repository: RecipeRepository;
  protected searchableFields = ["name", "code"];

  constructor(@inject(RECIPE_TYPES.RecipeRepository) repository: RecipeRepository) {
    super();
    this.repository = repository;
  }

  async create(data: DeepPartial<Recipe>, manager?: EntityManager, req?: Request): Promise<Recipe> {
    if (!manager) return withTransaction((tx) => this.create(data, tx, req));
    const { ingredients, ...recipe } = data;
    await this.validateIngredients(manager, ingredients, false);
    const created = await manager.save(Recipe, manager.create(Recipe, recipe));
    await this.syncIngredients(manager, created.id, ingredients!);
    const result = await this.repository.findById(created.id, false, manager);
    if (!result) throw new Error("Không thể đọc công thức vừa tạo");
    return result;
  }

  async update(id: string, data: Partial<Recipe>, manager?: EntityManager, req?: Request): Promise<Recipe | null> {
    if (!manager) return withTransaction((tx) => this.update(id, data, tx, req));
    const current = await manager.findOne(Recipe, {
      where: { id },
      lock: { mode: "pessimistic_write" },
    });
    if (!current) return null;
    const { ingredients, ...recipe } = data;
    if (ingredients !== undefined) {
      await this.validateIngredients(manager, ingredients, true);
    } else {
      const count = await manager.count(RecipeIngredient, { where: { recipeId: id } });
      if (!count) throw new ValidationError("Công thức phải có ít nhất một nguyên liệu");
    }
    if (Object.keys(recipe).length > 0) await manager.update(Recipe, id, recipe);
    if (ingredients !== undefined) {
      await this.syncIngredients(manager, id, ingredients);
      if (Object.keys(recipe).length === 0) {
        await manager.update(Recipe, id, { updatedAt: new Date() });
      }
    }
    const result = await this.repository.findById(id, false, manager);
    if (!result) throw new Error("Không thể đọc công thức vừa cập nhật");
    return result;
  }

  private async validateIngredients(
    manager: EntityManager,
    ingredients: DeepPartial<RecipeIngredient>[] | undefined,
    allowIds: boolean,
  ): Promise<void> {
    if (!ingredients?.length) throw new ValidationError("Công thức phải có ít nhất một nguyên liệu");
    const ids = ingredients.map((item) => item.id).filter((id): id is string => !!id);
    if ((!allowIds && ids.length > 0) || new Set(ids).size !== ids.length) {
      throw new ValidationError("ID nguyên liệu công thức không hợp lệ");
    }
    for (const item of [...ingredients].sort((a, b) => (a.ingredientId || "").localeCompare(b.ingredientId || ""))) {
      await validateIngredientUnit(manager, item.ingredientId, item.unitId ?? undefined);
    }
  }

  private async syncIngredients(
    manager: EntityManager,
    recipeId: string,
    input: DeepPartial<RecipeIngredient>[],
  ): Promise<void> {
    const existing = await manager.find(RecipeIngredient, {
      where: { recipeId },
      lock: { mode: "pessimistic_write" },
    });
    const byId = new Map(existing.map((item) => [item.id, item]));
    for (const item of input) {
      if (item.id && !byId.has(item.id)) {
        throw new ValidationError("Nguyên liệu không thuộc công thức này");
      }
    }
    const incomingIds = new Set(input.map((item) => item.id).filter(Boolean));
    for (const item of existing) {
      if (!incomingIds.has(item.id)) await manager.softDelete(RecipeIngredient, item.id);
    }
    for (const item of input) {
      const values = {
        ingredientId: item.ingredientId,
        unitId: item.unitId,
        quantity: item.quantity,
        isOptional: item.isOptional,
        note: item.note ?? null,
      };
      if (item.id) {
        await manager.update(RecipeIngredient, item.id, values);
      } else {
        await manager.save(RecipeIngredient, manager.create(RecipeIngredient, { ...values, recipeId }));
      }
    }
  }
}
