import { BaseEntity } from "@/shared/base/BaseEntity";
import {
  InventoryTransactionRefTypeEnum,
  InventoryTransactionTypeEnum,
  InventoryWasteReasonEnum,
} from "@/shared/constants/enum";
import { Check, Column, Entity, Index, JoinColumn, ManyToOne } from "typeorm";
import { Attribute } from "./Attribute";
import { FridgeItem } from "./FridgeItem";
import { Household } from "./Household";
import { Ingredient } from "./Ingredient";
import { User } from "./User";

@Entity("inventory_transactions")
@Index("idx_inventory_transactions_household_created", ["householdId", "createdAt"])
@Index("idx_inventory_transactions_fridge_item_created", ["fridgeItemId", "createdAt"])
@Check(
  "chk_inventory_transaction_quantities",
  `"quantityBefore" >= 0 AND "quantityAfter" >= 0 AND "quantityDelta" <> 0
   AND "quantityBefore" <> 'NaN'::numeric AND "quantityAfter" <> 'NaN'::numeric
   AND "quantityDelta" <> 'NaN'::numeric
   AND "quantityAfter" = "quantityBefore" + "quantityDelta"`,
)
@Check(
  "chk_inventory_transaction_costs",
  `("unitCost" IS NULL OR ("unitCost" >= 0 AND "unitCost" <> 'NaN'::numeric))
   AND ("valueDelta" IS NULL OR "valueDelta" <> 'NaN'::numeric)`,
)
@Check(
  "chk_inventory_transaction_waste",
  `("transactionType" = 'waste' AND "wasteReason" IS NOT NULL AND "quantityDelta" < 0)
   OR ("transactionType" <> 'waste' AND "wasteReason" IS NULL)`,
)
export class InventoryTransaction extends BaseEntity {
  @Column({ type: "uuid" })
  householdId: string;

  @Column({ type: "uuid" })
  fridgeItemId: string;

  @Column({ type: "uuid" })
  ingredientId: string;

  @Column({ type: "uuid" })
  unitId: string;

  @Column({
    type: "enum",
    enum: InventoryTransactionTypeEnum,
    enumName: "inventory_transactions_transaction_type_enum",
  })
  transactionType: InventoryTransactionTypeEnum;

  @Column({
    type: "enum",
    enum: InventoryWasteReasonEnum,
    enumName: "inventory_transactions_waste_reason_enum",
    nullable: true,
  })
  wasteReason: InventoryWasteReasonEnum | null;

  @Column({ type: "numeric", precision: 10, scale: 2 })
  quantityDelta: string;

  @Column({ type: "numeric", precision: 10, scale: 2 })
  quantityBefore: string;

  @Column({ type: "numeric", precision: 10, scale: 2 })
  quantityAfter: string;

  @Column({ type: "numeric", precision: 21, scale: 6, nullable: true })
  unitCost: string | null;

  @Column({ type: "numeric", precision: 15, scale: 2, nullable: true })
  valueDelta: string | null;

  @Column({
    type: "enum",
    enum: InventoryTransactionRefTypeEnum,
    enumName: "inventory_transactions_reference_type_enum",
    nullable: true,
  })
  referenceType: InventoryTransactionRefTypeEnum | null;

  @Column({ type: "uuid", nullable: true })
  referenceId: string | null;

  @Column({ type: "uuid", nullable: true })
  referenceDetailId: string | null;

  @Column({ type: "uuid", nullable: true })
  actorId: string | null;

  @ManyToOne(() => Household, { nullable: false, onDelete: "RESTRICT" })
  @JoinColumn({ name: "householdId" })
  household?: Household;

  @ManyToOne(() => FridgeItem, { nullable: false, onDelete: "RESTRICT" })
  @JoinColumn({ name: "fridgeItemId" })
  fridgeItem?: FridgeItem;

  @ManyToOne(() => Ingredient, { nullable: false, onDelete: "RESTRICT" })
  @JoinColumn({ name: "ingredientId" })
  ingredient?: Ingredient;

  @ManyToOne(() => Attribute, { nullable: false, onDelete: "RESTRICT" })
  @JoinColumn({ name: "unitId" })
  unit?: Attribute;

  @ManyToOne(() => User, { nullable: true, onDelete: "SET NULL" })
  @JoinColumn({ name: "actorId" })
  actor?: User | null;
}
