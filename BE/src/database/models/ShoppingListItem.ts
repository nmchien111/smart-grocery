import { BaseEntity, BaseNumericColumnOptions } from "@/shared/base/BaseEntity";
import { Column, Entity, JoinColumn, ManyToOne, OneToMany } from "typeorm";
import { Ingredient } from "./Ingredient";
import { ShoppingList } from "./ShoppingList";
import { Unit } from "./Unit";
import { FridgeItem } from "./FridgeItem";

@Entity("shopping_list_items")
export class ShoppingListItem extends BaseEntity {
    @Column({ type: "uuid" })
    shoppingListId: string;

    @Column({ type: "uuid" })
    ingredientId: string;

    @Column({ type: "uuid", nullable: true, default: null })
    unitId: string | null;

    @Column({ type: "decimal", precision: 10, scale: 2, default: 1 })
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

    @ManyToOne(() => Unit, { onDelete: "SET NULL" })
    @JoinColumn({ name: "unitId" })
    unit?: Unit | null;

    @OneToMany(() => FridgeItem, (fridgeItem) => fridgeItem.shoppingListItem)
    fridgeItems?: FridgeItem[];


}
