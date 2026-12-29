import { Entity } from "@/shared/base/entity";
import { Attribute } from "../attribute";
import { Ingredient } from "../ingredient";

export interface Unit extends Entity {
  code: string;

  name: string;

  baseUnitId: string | null;

  ingredientId: string | null;

  ingredient: Ingredient;

  unitId: string | null; // Tên đơn vị (Ví dụ: Vỉ, Hộp, Thùng)

  unit: Attribute | null; // Tham chiếu đến bảng Attribute để lấy tên đơn vị

  conversionRate: string;

  conversionFactor: number;

  baseUnit?: Unit | null;
}
