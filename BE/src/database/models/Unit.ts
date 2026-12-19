import {
  BaseEntity,
  BaseFactorNumericColumnOptions,
} from "@/shared/base/BaseEntity";
import { Column, Entity, Index, JoinColumn, ManyToOne } from "typeorm";
import { Attribute } from "./Attribute";

@Entity("units")
export class Unit extends BaseEntity {
  @Index({ unique: true })
  @Column({ type: "varchar", length: 24 })
  code: string;

  @Column({ type: "varchar", length: 80 })
  name: string;

  @Column({ type: "uuid", nullable: true, default: null })
  baseUnitId: string | null;

  @Column(BaseFactorNumericColumnOptions)
  conversionFactor: number;

  @ManyToOne(() => Unit, { onDelete: "SET NULL" })
  @JoinColumn({ name: "baseUnitId" })
  baseUnit?: Unit | null;
}
