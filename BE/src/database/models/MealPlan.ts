import { BaseEntity } from "@/shared/base/BaseEntity";
import { Check, Column, Entity, Index, JoinColumn, ManyToOne, OneToMany } from "typeorm";
import { Household } from "./Household";
import { MealPlanItem } from "./MealPlanItem";

@Entity("meal_plans")
@Index("uq_meal_plans_household_week", ["householdId", "startDate"], {
  unique: true,
  where: `"deletedAt" IS NULL`,
})
@Check("chk_meal_plan_week", `EXTRACT(ISODOW FROM "startDate") = 1 AND "endDate" = "startDate" + 6`)
export class MealPlan extends BaseEntity {
  @Column({ type: "varchar", length: 200 })
  name: string;

  @Column({ type: "uuid" })
  householdId: string;

  @Column({ type: "date" })
  startDate: string;

  @Column({ type: "date" })
  endDate: string;

  @Column({ type: "text", nullable: true, default: null })
  note: string | null;

  @ManyToOne(() => Household, { onDelete: "RESTRICT" })
  @JoinColumn({ name: "householdId" })
  household?: Household;

  @OneToMany(() => MealPlanItem, (item) => item.mealPlan)
  items?: MealPlanItem[];
}
