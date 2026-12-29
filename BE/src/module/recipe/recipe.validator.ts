import Decimal from "decimal.js";
import { z } from "zod";
import {
  BaseQuerySchema,
  BaseParamsSchema,
  BaseCreateSchema,
  BaseUpdateSchema,
} from "@/shared/base/BaseValidator";

const ingredientFields = {
  ingredientId: z.uuid(),
  unitId: z.uuid(),
  quantity: z.number().finite().positive().max(99999999.99)
    .refine((value) => new Decimal(value).decimalPlaces() <= 2, "Số lượng tối đa 2 chữ số thập phân"),
  isOptional: z.boolean().optional(),
  note: z.string().trim().nullable().optional(),
};

const createIngredients = z.array(z.object(ingredientFields)).min(1);
const updateIngredients = z.array(z.object({
  id: z.uuid().optional(),
  ...ingredientFields,
})).min(1).superRefine((ingredients, ctx) => {
  const ids = new Set<string>();
  ingredients.forEach((ingredient, index) => {
    if (ingredient.id && ids.has(ingredient.id)) {
      ctx.addIssue({ code: "custom", path: [index, "id"], message: "Nguyên liệu công thức bị trùng ID" });
    }
    if (ingredient.id) ids.add(ingredient.id);
  });
});

const recipeFields = {
  code: z.string().trim().min(1).max(200),
  name: z.string().trim().min(1).max(200),
  description: z.string().trim().nullable().optional(),
  instructions: z.string().trim().min(1),
  prepTimeMinutes: z.number().int().min(0).max(2147483647).nullable().optional(),
  cookTimeMinutes: z.number().int().min(0).max(2147483647).nullable().optional(),
  servings: z.number().int().min(1).max(2147483647),
  imageUrl: z.string().trim().max(500).nullable().optional(),
  isPopular: z.boolean().optional(),
};

export const CreateRecipeSchema = BaseCreateSchema.extend({
  ...recipeFields,
  ingredients: createIngredients,
});

export const UpdateRecipeSchema = BaseUpdateSchema.extend({
  ...z.object(recipeFields).partial().shape,
  ingredients: updateIngredients.optional(),
});

export const RecipeQuerySchema = BaseQuerySchema;
export const RecipeParamsSchema = BaseParamsSchema;

export type CreateRecipeDto = z.infer<typeof CreateRecipeSchema>;
export type UpdateRecipeDto = z.infer<typeof UpdateRecipeSchema>;
export type RecipeQueryDto = z.infer<typeof RecipeQuerySchema>;
export type RecipeParamsDto = z.infer<typeof RecipeParamsSchema>;
