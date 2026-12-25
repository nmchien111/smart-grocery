import { BaseEntity } from "@/shared/base/BaseEntity";

import { Entity, Column } from "typeorm";

@Entity("shopping_lists")
export class ShoppingList extends BaseEntity {



    @Column("varchar", { length: 255, nullable: false })
    name!: string;

    @Column("text", { nullable: false })
    description!: string;

    @Column("varchar", { length: 255, nullable: false })
    status!: string;

}