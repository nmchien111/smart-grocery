import { BaseEntity, BaseNumericColumnOptions } from "@/shared/base/BaseEntity";
import { Column, Entity, JoinColumn, ManyToOne, OneToMany } from "typeorm";
import { Ingredient } from "./Ingredient";
import { ShoppingList } from "./ShoppingList";
import { Attribute } from "./Attribute";
import { FridgeItem } from "./FridgeItem";

@Entity("shopping_list_items")
export class ShoppingListItem extends BaseEntity {
  @Column({ type: "uuid" })
  shoppingListId: string;

  @Column({ type: "uuid" })
  ingredientId: string;

  @Column({ type: "uuid" })
  unitId: string;

  @Column({ ...BaseNumericColumnOptions, precision: 10, default: 1 })
  quantity: number;

  @Column(BaseNumericColumnOptions)
  totalPrice: number;

  @Column({ type: "boolean", default: false })
  isPurchased: boolean;

  @ManyToOne(() => ShoppingList, { onDelete: "CASCADE" })
  @JoinColumn({ name: "shoppingListId" })
  shoppingList?: ShoppingList;

  @ManyToOne(() => Ingredient, { onDelete: "CASCADE" })
  @JoinColumn({ name: "ingredientId" })
  ingredient?: Ingredient;

  @ManyToOne(() => Attribute, { onDelete: "RESTRICT" })
  @JoinColumn({ name: "unitId" })
  unit?: Attribute;

  @OneToMany(() => FridgeItem, (fridgeItem) => fridgeItem.shoppingListItem)
  fridgeItems?: FridgeItem[];
}
