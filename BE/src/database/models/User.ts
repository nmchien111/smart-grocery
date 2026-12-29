import { BaseEntity } from "@/shared/base/BaseEntity";
import { Column, Entity, JoinColumn, ManyToOne, OneToMany } from "typeorm";
import { Role } from "./Role";
import { GenderEnum } from "@/shared/constants/enum";
import { UserNotification } from "./UserNotification";
import { Address } from "@/shared/base/BaseValidator";
import { Attribute } from "./Attribute";
import { Household } from "./Household";
import { HouseholdMember } from "./HouseholdMember";

@Entity("users")
export class User extends BaseEntity {
  @Column({ type: "varchar", length: 50, nullable: true, default: null })
  code: string | null;

  @Column({ type: "varchar", length: 100, nullable: true })
  username: string | null;

  @Column({ type: "varchar", length: 255, nullable: true, select: false })
  password: string | null;

  @Column({ type: "varchar", length: 255 })
  name: string;

  @Column({ type: "boolean", default: true })
  canLogin: boolean;

  @Column({ type: "varchar", length: 255, nullable: true, default: null })
  email: string | null;

  @Column({ type: "uuid", nullable: true })
  positionId: string | null;

  @Column({ type: "jsonb", nullable: true, default: null })
  address: Address | null; // danh sách địa chỉ

  @Column({
    type: "varchar",
    length: 255,
    nullable: true,
    default: null,
  })
  phone: string | null;

  @Column({ type: "timestamptz", nullable: true, default: null })
  dob: Date | null;

  @Column({
    type: "numeric",
    precision: 10,
    scale: 2,
    nullable: true,
    default: null,
  })
  weight: string | null;

  @Column({
    type: "numeric",
    precision: 10,
    scale: 2,
    nullable: true,
    default: null,
  })
  height: string | null;

  @Column({ type: "boolean", default: true })
  isActive: boolean;

  @Column({ type: "boolean", default: false })
  onboardingRequired: boolean;

  @Column({ type: "enum", enum: GenderEnum, nullable: true, default: null })
  gender: GenderEnum | null;

  @Column({ type: "uuid", nullable: true, default: null })
  roleId: string | null;

  @Column({ type: "uuid", nullable: true, default: null })
  householdMemberId: string | null;

  @ManyToOne(() => Role, {
    onDelete: "SET NULL",
  })
  @JoinColumn({ name: "roleId" })
  role?: Role | null;

  @ManyToOne(() => Attribute, { onDelete: "SET NULL" })
  @JoinColumn({ name: "positionId" })
  position: Attribute | null;

  @ManyToOne(() => HouseholdMember, { onDelete: "SET NULL" })
  @JoinColumn({ name: "householdMemberId" })
  householdMember: HouseholdMember | null;

  @OneToMany(() => UserNotification, (notification) => notification.user)
  userNotifications?: UserNotification[];
}
