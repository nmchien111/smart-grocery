import { BaseEntity } from "@/shared/base/BaseEntity";
import { HouseholdLeaveRequestStatusEnum } from "@/shared/constants/enum";
import { Column, Entity, Index, JoinColumn, ManyToOne } from "typeorm";
import { HouseholdMember } from "./HouseholdMember";
import { User } from "./User";

@Entity("household_leave_requests")
@Index("uq_household_leave_request_pending", ["memberId"], {
  unique: true,
  where: `"status" = 'PENDING' AND "deletedAt" IS NULL`,
})
export class HouseholdLeaveRequest extends BaseEntity {
  @Column({ type: "uuid" })
  memberId: string;

  @ManyToOne(() => HouseholdMember, { nullable: false, onDelete: "RESTRICT" })
  @JoinColumn({ name: "memberId" })
  member?: HouseholdMember;

  @Column({
    type: "enum",
    enum: HouseholdLeaveRequestStatusEnum,
    default: HouseholdLeaveRequestStatusEnum.PENDING,
  })
  status: HouseholdLeaveRequestStatusEnum;

  @Column({ type: "text", nullable: true, default: null })
  reason: string | null;

  @Column({ type: "uuid", nullable: true, default: null })
  decidedById: string | null;

  @ManyToOne(() => User, { onDelete: "SET NULL" })
  @JoinColumn({ name: "decidedById" })
  decidedBy?: User | null;

  @Column({ type: "timestamptz", nullable: true, default: null })
  decidedAt: Date | null;
}
