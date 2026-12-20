import { BaseEntity } from "@/shared/base/BaseEntity";
import { Column, Entity, JoinColumn, ManyToOne } from "typeorm";
import { Ingredient } from "./Ingredient";
import { Recipe } from "./Recipe";
import { Unit } from "./Unit";

@Entity("recipe_ingredients")
export class RecipeIngredient extends BaseEntity {
  @Column({ type: "uuid" })
  recipeId: string;

  @Column({ type: "uuid" })
  ingredientId: string;

  @Column({ type: "uuid", nullable: true, default: null })
  unitId: string | null;

  @Column({ type: "decimal", precision: 10, scale: 2, default: 1 })
  quantity: number;

  @Column({ type: "text", nullable: true, default: null })
  note: string | null;

  @ManyToOne(() => Recipe, (recipe) => recipe.ingredients, {
    onDelete: "CASCADE",
  })
  @JoinColumn({ name: "recipeId" })
  recipe?: Recipe;

  @ManyToOne(() => Ingredient, { onDelete: "CASCADE" })
  @JoinColumn({ name: "ingredientId" })
  ingredient?: Ingredient;

  @ManyToOne(() => Unit, { onDelete: "SET NULL" })
  @JoinColumn({ name: "unitId" })
  unit?: Unit | null;
}
