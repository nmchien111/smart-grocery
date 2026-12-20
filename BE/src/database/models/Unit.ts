import {
  BaseEntity,
  BaseFactorNumericColumnOptions,
} from "@/shared/base/BaseEntity";
import { Column, Entity, Index, JoinColumn, ManyToOne, OneToMany } from "typeorm";
import { Attribute } from "./Attribute";
import { Ingredient } from "./Ingredient";

@Entity("units")
export class Unit extends BaseEntity {
  @Index({ unique: true })
  @Column({ type: "varchar", length: 24 })
  code: string;

  @Column({ type: "varchar", length: 80 })
  name: string;

  @Column({ type: "uuid", nullable: true, default: null })
  baseUnitId: string | null;

  @Column({ type: "uuid", nullable: true, default: null })
  ingredientId: string | null;

  @ManyToOne(() => Ingredient, { onDelete: "CASCADE" })
  @JoinColumn({ name: "ingredientId" })
  ingredient: Ingredient;


  @Column({ type: "uuid", nullable: true, default: null })
  unitId: string | null; // Tên đơn vị (Ví dụ: Vỉ, Hộp, Thùng)

  @ManyToOne(() => Attribute, { onDelete: "SET NULL" })
  @JoinColumn({ name: "unitId" })
  unit: Attribute | null; // Tham chiếu đến bảng Attribute để lấy tên đơn vị

  @Column({ type: "int" })
  conversionRate: number; // Tỉ lệ quy đổi TÍNH THEO ĐƠN VỊ CƠ SỞ (Ví dụ: Vỉ = 10, Hộp = 100)


  @Column(BaseFactorNumericColumnOptions)
  conversionFactor: number;

  @ManyToOne(() => Unit, { onDelete: "SET NULL" })
  @JoinColumn({ name: "baseUnitId" })
  baseUnit?: Unit | null;


}
