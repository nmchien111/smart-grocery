import { BaseEntity, BaseNumericColumnOptions } from "@/shared/base/BaseEntity";
import { Column, Entity, JoinColumn, ManyToOne } from "typeorm";
import { Ingredient } from "./Ingredient";
import { Attribute } from "./Attribute";
import { ShoppingListItem } from "./ShoppingListItem";
import {
  FridgeItemStatusEnum,
  StorageLocationEnum,
} from "@/shared/constants/enum";
import { Household } from "./Household";

@Entity("fridge_items")
export class FridgeItem extends BaseEntity {
  @Column({ type: "uuid" })
  ingredientId: string;

  @Column({ type: "uuid" })
  unitId: string;

  @Column({ type: "decimal", precision: 10, scale: 2, default: 1 })
  quantity: number;

  @Column({ type: "timestamp", nullable: true, default: null })
  expiryDate: Date | null;

  @Column({ type: "enum", enum: StorageLocationEnum, nullable: false })
  location: StorageLocationEnum;

  @Column(BaseNumericColumnOptions)
  price: number;

  @Column({ type: "uuid", nullable: false })
  householdId: string;

  @Column({
    type: "enum",
    enum: FridgeItemStatusEnum,
    nullable: false,
    default: FridgeItemStatusEnum.AVAILABLE,
  })
  status: FridgeItemStatusEnum;

  @Column({ type: "uuid", nullable: false })
  shoppingListItemId: string;

  @ManyToOne(() => ShoppingListItem, { onDelete: "SET NULL" })
  @JoinColumn({ name: "shoppingListItemId" })
  shoppingListItem: ShoppingListItem;

  @ManyToOne(() => Ingredient, { onDelete: "CASCADE" })
  @JoinColumn({ name: "ingredientId" })
  ingredient?: Ingredient;

  @ManyToOne(() => Household, { onDelete: "RESTRICT" })
  @JoinColumn({ name: "householdId" })
  household?: Household;

  @ManyToOne(() => Attribute, { onDelete: "RESTRICT" })
  @JoinColumn({ name: "unitId" })
  unit?: Attribute;
}
