import { BaseEntity, BaseNumericColumnOptions } from "@/shared/base/BaseEntity";
import { Column, Entity, JoinColumn, ManyToOne } from "typeorm";
import { Ingredient } from "./Ingredient";
import { Unit } from "./Unit";
import { ShoppingListItem } from "./ShoppingListItem";
import { StorageLocationEnum } from "@/shared/constants/enum";

@Entity("fridge_items")
export class FridgeItem extends BaseEntity {
    @Column({ type: "uuid" })
    ingredientId: string;

    @Column({ type: "uuid", nullable: true, default: null })
    unitId: string | null;

    @Column({ type: "decimal", precision: 10, scale: 2, default: 1 })
    quantity: number;

    @Column({ type: "timestamp", nullable: true, default: null })
    expiryDate: Date | null;

    @Column({ type: "enum", enum: StorageLocationEnum, nullable: false })
    location: StorageLocationEnum;

    @Column(BaseNumericColumnOptions)
    price: number;

    @Column({ type: "uuid", nullable: false })
    shoppingListItemId: string;

    @ManyToOne(() => ShoppingListItem, { onDelete: "CASCADE" })
    @JoinColumn({ name: "shoppingListItemId" })
    shoppingListItem: ShoppingListItem;

    @ManyToOne(() => Ingredient, { onDelete: "CASCADE" })
    @JoinColumn({ name: "ingredientId" })
    ingredient?: Ingredient;

    @ManyToOne(() => Unit, { onDelete: "SET NULL" })
    @JoinColumn({ name: "unitId" })
    unit?: Unit | null;
}
