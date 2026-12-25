import { BaseEntity } from "@/shared/base/BaseEntity";
import { Column, Entity, JoinColumn, ManyToOne, OneToMany } from "typeorm";
import { Household } from "./Household";
import { MealPlanItem } from "./MealPlanItem";

@Entity("meal_plans")
export class MealPlan extends BaseEntity {
  @Column({ type: "varchar", length: 200 })
  name: string;

  @Column({ type: "uuid", nullable: true, default: null })
  householdId: string | null;

  @Column({ type: "date" })
  startDate: string;

  @Column({ type: "date" })
  endDate: string;

  @Column({ type: "text", nullable: true, default: null })
  note: string | null;

  @ManyToOne(() => Household, { onDelete: "CASCADE" })
  @JoinColumn({ name: "householdId" })
  household?: Household | null;

  @OneToMany(() => MealPlanItem, (item) => item.mealPlan)
  items?: MealPlanItem[];
}
