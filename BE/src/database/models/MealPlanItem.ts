import { BaseEntity } from "@/shared/base/BaseEntity";
import { Column, Entity, JoinColumn, ManyToOne } from "typeorm";
import { MealPlan } from "./MealPlan";
import { Recipe } from "./Recipe";

@Entity("meal_plan_items")
export class MealPlanItem extends BaseEntity {
  @Column({ type: "uuid" })
  mealPlanId: string;

  @Column({ type: "uuid" })
  recipeId: string;

  @Column({ type: "date" })
  date: string;

  @Column({ type: "varchar", length: 50 })
  mealType: string;

  @Column({ type: "int", default: 1 })
  servings: number;

  @Column({ type: "text", nullable: true, default: null })
  note: string | null;

  @ManyToOne(() => MealPlan, (mealPlan) => mealPlan.items, {
    onDelete: "CASCADE",
  })
  @JoinColumn({ name: "mealPlanId" })
  mealPlan?: MealPlan;

  @ManyToOne(() => Recipe, { onDelete: "CASCADE" })
  @JoinColumn({ name: "recipeId" })
  recipe?: Recipe;
}
