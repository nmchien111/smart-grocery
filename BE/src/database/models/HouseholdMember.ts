import { BaseEntity } from "@/shared/base/BaseEntity";
import { Column, Entity, JoinColumn, ManyToOne, Unique } from "typeorm";
import { Household } from "./Household";
import { User } from "./User";
import { HouseholdMemberRoleEnum } from "@/shared/constants/enum";

@Entity("household_members")
@Unique(["householdId", "userId"])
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

  @ManyToOne(() => Household, (household) => household.members, {
    onDelete: "CASCADE",
  })
  @JoinColumn({ name: "householdId" })
  household?: Household;

  @ManyToOne(() => User, { onDelete: "CASCADE" })
  @JoinColumn({ name: "userId" })
  user?: User;
}
