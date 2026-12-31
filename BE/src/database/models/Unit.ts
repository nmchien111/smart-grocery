import {
  BaseEntity,
  BaseFactorNumericColumnOptions,
} from "@/shared/base/BaseEntity";
import {
  Column,
  Check,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  OneToMany,
} from "typeorm";
import { Attribute } from "./Attribute";
import { Ingredient } from "./Ingredient";

@Entity("units")
@Check(
  "chk_units_ingredient_conversion_rate",
  `"ingredientId" IS NULL OR ("conversionRate" > 0 AND "conversionRate" <> 'NaN'::numeric)`,
)
@Index("uq_units_active_ingredient_unit", ["ingredientId", "unitId"], {
  unique: true,
  where: '"ingredientId" IS NOT NULL AND "unitId" IS NOT NULL AND "deletedAt" IS NULL',
})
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

  @ManyToOne(() => Attribute, { onDelete: "RESTRICT" })
  @JoinColumn({ name: "unitId" })
  unit: Attribute | null; // Tham chiếu đến bảng Attribute để lấy tên đơn vị

  @Column({ type: "numeric", precision: 18, scale: 6 })
  conversionRate: string;

  @Column(BaseFactorNumericColumnOptions)
  conversionFactor: number;

  @ManyToOne(() => Unit, { onDelete: "SET NULL" })
  @JoinColumn({ name: "baseUnitId" })
  baseUnit?: Unit | null;
}
