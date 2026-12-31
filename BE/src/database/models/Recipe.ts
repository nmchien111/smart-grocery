import { BaseEntity } from "@/shared/base/BaseEntity";
import { Column, Entity, OneToMany } from "typeorm";
import { RecipeIngredient } from "./RecipeIngredient";

@Entity("recipes")
export class Recipe extends BaseEntity {
  @Column({ type: "varchar", length: 200 })
  code: string;

  @Column({ type: "varchar", length: 200 })
  name: string;

  @Column({ type: "text", nullable: true, default: null })
  description: string | null;

  @Column({ type: "text" })
  instructions: string;

  @Column({ type: "int", nullable: true, default: null })
  prepTimeMinutes: number | null;

  @Column({ type: "int", nullable: true, default: null })
  cookTimeMinutes: number | null;

  @Column({ type: "int", default: 1 })
  servings: number;

  @Column({ type: "varchar", length: 500, nullable: true, default: null })
  imageUrl: string | null;

  @Column({ type: "boolean", default: false })
  isPopular: boolean;

  @OneToMany(() => RecipeIngredient, (ri) => ri.recipe)
  ingredients?: RecipeIngredient[];
}
