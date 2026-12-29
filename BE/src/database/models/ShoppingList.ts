import { BaseEntity, BaseNumericColumnOptions } from "@/shared/base/BaseEntity";
import { ShoppingListStatusEnum } from "@/shared/constants/enum";
import { Entity, Column, ManyToOne, OneToMany, JoinColumn } from "typeorm";
import { Household } from "./Household";
import { ShoppingListItem } from "./ShoppingListItem";

@Entity("shopping_lists")
export class ShoppingList extends BaseEntity {
  @Column({ type: "varchar", length: 255, nullable: false })
  name: string;

  @Column({ type: "text", nullable: false })
  description: string;

  @Column({
    type: "enum",
    enum: ShoppingListStatusEnum,
    default: ShoppingListStatusEnum.OPEN,
  })
  status: ShoppingListStatusEnum;

  @Column(BaseNumericColumnOptions)
  totalAmount: number;

  @Column({ type: "date", nullable: true })
  shoppingDate: string | null;

  @Column({ type: "uuid", nullable: false })
  householdId: string;

  @ManyToOne(() => Household, { onDelete: "RESTRICT" })
  @JoinColumn({ name: "householdId" })
  houseHold: Household;

  @OneToMany(
    () => ShoppingListItem,
    (shoppingListItem) => shoppingListItem.shoppingList,
  )
  shoppingListItems?: ShoppingListItem[];
}
