import { BaseEntity } from "@/shared/base/BaseEntity";
import { Entity, Column, Index, JoinColumn, ManyToOne } from "typeorm";
import { ActivityLevelEnum, DietTypeEnum } from "@/shared/constants/enum";
import { Household } from "./Household";
import { User } from "./User";

@Entity("user_dietary_profiles")
@Index("uq_user_dietary_profiles_personal", ["userId"], {
  unique: true,
  where: `"userId" IS NOT NULL AND "householdId" IS NULL AND "deletedAt" IS NULL`,
})
export class UserDietaryProfile extends BaseEntity {
  @Column({ type: "uuid", nullable: true, default: null })
  userId: string | null;

  @Column({ type: "uuid", nullable: true, default: null })
  householdId: string | null;

  @Column({ type: "enum", enum: DietTypeEnum, default: DietTypeEnum.NORMAL })
  dietType: DietTypeEnum;

  @Column({ type: "jsonb", default: [] })
  allergies: string[];

  @Column({ type: "boolean", default: false })
  allergiesConfirmed: boolean;

  @Column({ type: "jsonb", default: [] })
  dislikedIngredients: string[];

  @Column({ type: "int", nullable: true, default: null })
  calorieTarget: number | null;

  @Column({ type: "real", nullable: true, default: null })
  heightCm: number | null;

  @Column({ type: "real", nullable: true, default: null })
  weightKg: number | null;

  @Column({ type: "varchar", length: 20, nullable: true, default: null })
  activityLevel: ActivityLevelEnum | null;

  @ManyToOne(() => User, { onDelete: "CASCADE" })
  @JoinColumn({ name: "userId" })
  user?: User | null;

  @ManyToOne(() => Household, { onDelete: "CASCADE" })
  @JoinColumn({ name: "householdId" })
  household?: Household | null;
}
