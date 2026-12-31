import { inject, injectable } from "inversify";
import { In, Raw } from "typeorm";
import DatabaseConfig from "@/config/database";
import { Attribute } from "@/database/models/Attribute";
import { Ingredient } from "@/database/models/Ingredient";
import { AttributeTypeEnum } from "@/shared/constants/enum";
import { ForbiddenError, ValidationError } from "@/shared/types/errors";
import { RECIPE_TYPES } from "./recipe.types";
import { RecipeAiCatalog, RecipeAiClient } from "./recipeAi.client";
import { GenerateRecipeDraftDto } from "./recipeAi.validator";

const normalize = (value: string) => value.normalize("NFKC").trim().toLocaleLowerCase("vi-VN");

// Keeps the prompt bounded; ingredients picked by the user are always included
const MAX_CATALOG_SIZE = 300;

const ingredientFields = {
  select: {
    id: true, name: true, baseUnitId: true,
    baseUnit: { id: true, name: true, type: true },
    units: { id: true, unit: { id: true, name: true, type: true } },
  },
  relations: { baseUnit: true, units: { unit: true } },
};

function usableUnits(ingredient: Ingredient): Attribute[] {
  const units = [ingredient.baseUnit, ...(ingredient.units ?? []).map((conversion) => conversion.unit)]
    .filter((unit): unit is Attribute => !!unit && unit.type === AttributeTypeEnum.UNIT);
  return [...new Map(units.map((unit) => [unit.id, unit])).values()];
}

function uniqueMatch<T>(items: T[], name: string, getName: (item: T) => string): T | null {
  const matches = items.filter((item) => normalize(getName(item)) === normalize(name));
  return matches.length === 1 ? matches[0] : null;
}

@injectable()
export class RecipeAiService {
  constructor(@inject(RECIPE_TYPES.RecipeAiClient) private client: RecipeAiClient) {}

  async generate(input: GenerateRecipeDraftDto) {
    if (input.geminiConsent !== true) throw new ForbiddenError("Cần xác nhận gửi yêu cầu tới Gemini");
    const recipes = await this.client.generate(input, await this.loadCatalog(input.ingredientIds ?? []));
    const names = [...new Set(recipes.flatMap((recipe) => recipe.ingredients.map((item) => normalize(item.name))))];
    const ingredients = await DatabaseConfig.manager.find(Ingredient, {
      where: { name: Raw((alias) => `LOWER(TRIM(${alias})) IN (:...names)`, { names }) },
      ...ingredientFields,
    });
    return recipes.map((recipe) => ({
      ...recipe,
      ingredients: recipe.ingredients.map((item) => {
        const ingredient = uniqueMatch(ingredients, item.name, (entry) => entry.name);
        const unit = uniqueMatch(ingredient ? usableUnits(ingredient) : [], item.unit, (entry) => entry.name);
        return {
          ...item,
          ingredientMatch: ingredient ? { id: ingredient.id, name: ingredient.name } : null,
          unitMatch: unit ? { id: unit.id, name: unit.name } : null,
        };
      }),
    }));
  }

  private async loadCatalog(ingredientIds: string[]): Promise<RecipeAiCatalog> {
    const ids = [...new Set(ingredientIds)];
    const required = ids.length
      ? await DatabaseConfig.manager.find(Ingredient, { where: { id: In(ids) }, ...ingredientFields })
      : [];
    if (required.length !== ids.length) throw new ValidationError("Nguyên liệu đã chọn không còn tồn tại");
    const others = await DatabaseConfig.manager.find(Ingredient, {
      ...ingredientFields,
      // TypeORM needs the sort column selected when combining relations with take
      select: { ...ingredientFields.select, isVerified: true },
      order: { isVerified: "DESC", name: "ASC" },
      take: MAX_CATALOG_SIZE,
    });
    const catalog = [...new Map([...required, ...others].map((item) => [item.id, item])).values()]
      .slice(0, MAX_CATALOG_SIZE);
    if (!catalog.length) throw new ValidationError("Chưa có nguyên liệu nào trong danh mục");
    return {
      availableIngredients: catalog.map((item) => ({
        name: item.name,
        units: usableUnits(item).map((unit) => unit.name),
      })),
      requiredIngredients: required.map((item) => item.name),
    };
  }
}
