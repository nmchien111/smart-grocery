import { BaseEntity } from "@/shared/base/BaseEntity";
import {
  Column,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  OneToMany,
} from "typeorm";
import { User } from "./User";
import { HouseholdMember } from "./HouseholdMember";
import { HouseholdStatusEnum } from "@/shared/constants/enum";
import { FridgeItem } from "./FridgeItem";

@Entity("households")
export class Household extends BaseEntity {
  @Column({ type: "varchar", length: 50, nullable: true, default: null })
  code: string | null;

  @Column({ type: "varchar", length: 120 })
  name: string;

  @Index({ unique: true })
  @Column({ type: "varchar", length: 32, nullable: true, default: null })
  inviteCode: string | null;

  @Column({ type: "timestamptz", nullable: true, default: null })
  inviteExpiresAt: Date | null;

  @Column({ type: "boolean", default: true })
  isActive: boolean;

  @Column({
    type: "enum",
    enum: HouseholdStatusEnum,
    default: HouseholdStatusEnum.ACTIVE,
  })
  status: HouseholdStatusEnum;

  @Column({ type: "uuid", nullable: true, default: null })
  createdById: string | null;

  @ManyToOne(() => User, { onDelete: "SET NULL" })
  @JoinColumn({ name: "createdById" })
  createdBy?: User | null;

  @Column({ type: "uuid", nullable: true, default: null })
  lastOwnerId: string | null;

  @ManyToOne(() => User, { onDelete: "SET NULL" })
  @JoinColumn({ name: "lastOwnerId" })
  lastOwner?: User | null;

  @OneToMany(() => HouseholdMember, (member) => member.household)
  members?: HouseholdMember[];

  @OneToMany(() => FridgeItem, (fridgeItem) => fridgeItem.household)
  fridgeItems: FridgeItem[];
}
