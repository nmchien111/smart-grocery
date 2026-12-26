import { Attribute } from "@/database/models/Attribute";
import { Ingredient } from "@/database/models/Ingredient";
import { Unit } from "@/database/models/Unit";
import { AttributeTypeEnum } from "@/shared/constants/enum";
import { ValidationError } from "@/shared/types/errors";
import { EntityManager } from "typeorm";

export async function validateIngredientUnit(
  manager: EntityManager,
  ingredientId: string | undefined,
  unitId: string | undefined,
): Promise<void> {
  if (!ingredientId || !unitId) {
    throw new ValidationError("Cần chọn nguyên liệu và đơn vị tính");
  }

  const ingredient = await manager.findOne(Ingredient, {
    where: { id: ingredientId },
    lock: { mode: "pessimistic_write" },
  });
  if (!ingredient) throw new ValidationError("Nguyên liệu không tồn tại");

  const attribute = await manager.findOne(Attribute, {
    where: { id: unitId, type: AttributeTypeEnum.UNIT },
    lock: { mode: "pessimistic_read" },
  });
  if (!attribute) throw new ValidationError("Đơn vị tính không hợp lệ");

  if (ingredient.baseUnitId === unitId) return;

  const conversion = await manager.findOne(Unit, {
    where: { ingredientId, unitId },
  });
  if (!conversion) {
    throw new ValidationError("Đơn vị không có quy đổi cho nguyên liệu này");
  }
}
