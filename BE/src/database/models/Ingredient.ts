import { BaseEntity } from "@/shared/base/BaseEntity";
import { Entity, Column, JoinColumn, ManyToOne, OneToMany } from "typeorm";
import { Attribute } from "./Attribute";
import { Unit } from "./Unit";
import { FridgeItem } from "./FridgeItem";

@Entity("ingredients")
export class Ingredient extends BaseEntity {
  @Column({ type: "varchar", length: 150 })
  name: string;

  @Column({ type: "uuid", nullable: true, default: null })
  categoryId: string | null;

  @Column({ type: "uuid" })
  defaultUnitId: string;

  @Column({ type: "int", nullable: true, default: null })
  defaultShelfLifeDays: number | null;

  @Column({ type: "text", nullable: true, default: null })
  storageTip: string | null;

  @Column({ type: "boolean", default: false })
  isVerified: boolean;

  @Column({ type: "uuid", nullable: true, default: null })
  unitId: string | null;

  @ManyToOne(() => Attribute, { onDelete: "SET NULL" })
  @JoinColumn({ name: "categoryId" })
  category?: Attribute | null;

  @ManyToOne(() => Unit, { onDelete: "RESTRICT" })
  @JoinColumn({ name: "defaultUnitId" })
  defaultUnit?: Unit;

  @OneToMany(() => Unit, (unit) => unit.ingredient)
  units?: Unit[];

  @OneToMany(() => FridgeItem, (fridgeItem) => fridgeItem.ingredient)
  fridgeItems?: FridgeItem[];
}
