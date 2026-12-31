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
  baseUnitId: string;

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

  @ManyToOne(() => Attribute, { onDelete: "RESTRICT" })
  @JoinColumn({ name: "baseUnitId" })
  baseUnit?: Attribute;

  @OneToMany(() => Unit, (unit) => unit.ingredient)
  units?: Unit[];

  @OneToMany(() => FridgeItem, (fridgeItem) => fridgeItem.ingredient)
  fridgeItems?: FridgeItem[];
}
