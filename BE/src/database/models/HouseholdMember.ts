import { BaseEntity } from "@/shared/base/BaseEntity";
import { Column, Entity, Index, JoinColumn, ManyToOne } from "typeorm";
import { Household } from "./Household";
import { User } from "./User";
import { HouseholdMemberRoleEnum } from "@/shared/constants/enum";

@Entity("household_members")
@Index("uq_hm_active_user", ["userId"], {
  unique: true,
  where: '"leftAt" IS NULL AND "deletedAt" IS NULL',
})
@Index("uq_hm_active_household_user", ["householdId", "userId"], {
  unique: true,
  where: '"leftAt" IS NULL AND "deletedAt" IS NULL',
})
@Index("idx_hm_household_role_active", ["householdId", "role"], {
  where: '"leftAt" IS NULL AND "deletedAt" IS NULL',
})
export class HouseholdMember extends BaseEntity {
  @Column({ type: "uuid" })
  householdId: string;

  @Column({ type: "uuid" })
  userId: string;

  @Column({
    type: "enum",
    enum: HouseholdMemberRoleEnum,
    default: HouseholdMemberRoleEnum.MEMBER,
  })
  role: HouseholdMemberRoleEnum;

  @Column({ type: "timestamptz", default: () => "NOW()" })
  joinedAt: Date;

  @Column({ type: "timestamptz", nullable: true, default: null })
  leftAt: Date | null;

  @Column({ type: "boolean", default: false })
  aiDietaryConsent: boolean;

  @Column({ type: "boolean", default: false })
  geminiDietaryConsent: boolean;

  @ManyToOne(() => Household, (household) => household.members, {
    onDelete: "CASCADE",
  })
  @JoinColumn({ name: "householdId" })
  household?: Household;

  @ManyToOne(() => User, { onDelete: "CASCADE" })
  @JoinColumn({ name: "userId" })
  user?: User;
}
