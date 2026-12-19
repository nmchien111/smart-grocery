import { BaseEntity } from "@/shared/base/BaseEntity";
import { Entity, Column, JoinColumn, ManyToOne } from "typeorm";
import { DietTypeEnum } from "@/shared/constants/enum";
import { Household } from "./Household";
import { User } from "./User";

@Entity("user_dietary_profiles")
export class UserDietaryProfile extends BaseEntity {
  @Column({ type: "uuid", nullable: true, default: null })
  userId: string | null;

  @Column({ type: "uuid", nullable: true, default: null })
  householdId: string | null;

  @Column({ type: "enum", enum: DietTypeEnum, default: DietTypeEnum.NORMAL })
  dietType: DietTypeEnum;

  @Column({ type: "jsonb", default: [] })
  allergies: string[];

  @Column({ type: "jsonb", default: [] })
  dislikedIngredients: string[];

  @Column({ type: "int", nullable: true, default: null })
  calorieTarget: number | null;

  @ManyToOne(() => User, { onDelete: "CASCADE" })
  @JoinColumn({ name: "userId" })
  user?: User | null;

  @ManyToOne(() => Household, { onDelete: "CASCADE" })
  @JoinColumn({ name: "householdId" })
  household?: Household | null;
}
