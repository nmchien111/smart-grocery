import { BaseEntity } from "@/shared/base/BaseEntity";
import { Column, Entity, JoinColumn, ManyToOne } from "typeorm";
import { FridgeItem } from "./FridgeItem";
import { Ingredient } from "./Ingredient";
import { Unit } from "./Unit";

@Entity("inventory_transactions")
export class InventoryTransaction extends BaseEntity {
  @Column({ type: "uuid", nullable: true, default: null })
  fridgeItemId: string | null;

  @Column({ type: "uuid" })
  ingredientId: string;

  @Column({ type: "uuid", nullable: true, default: null })
  unitId: string | null;

  @Column({ type: "varchar", length: 50 })
  referenceType: string;

  @Column({ type: "decimal", precision: 10, scale: 2 })
  quantityDelta: number;

  @Column({ type: "text", nullable: true, default: null })
  note: string | null;

  @ManyToOne(() => FridgeItem, { onDelete: "SET NULL" })
  @JoinColumn({ name: "fridgeItemId" })
  fridgeItem?: FridgeItem | null;

  @ManyToOne(() => Ingredient, { onDelete: "CASCADE" })
  @JoinColumn({ name: "ingredientId" })
  ingredient?: Ingredient;

  @ManyToOne(() => Unit, { onDelete: "SET NULL" })
  @JoinColumn({ name: "unitId" })
  unit?: Unit | null;
}
