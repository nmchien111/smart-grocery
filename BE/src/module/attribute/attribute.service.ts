import { injectable, inject } from "inversify";
import { BaseService } from "@/shared/base/BaseService";
import { Attribute } from "@/database/models/Attribute";
import { FridgeItem } from "@/database/models/FridgeItem";
import { Ingredient } from "@/database/models/Ingredient";
import { ShoppingListItem } from "@/database/models/ShoppingListItem";
import { Unit } from "@/database/models/Unit";
import { AttributeTypeEnum } from "@/shared/constants/enum";
import { ConflictError, NotFoundError } from "@/shared/types/errors";
import { AttributeRepository } from "./attribute.repository";
import { ATTRIBUTE_TYPES } from "./attribute.types";
import { EntityManager } from "typeorm";

@injectable()
export class AttributeService extends BaseService<Attribute> {
  protected repository: AttributeRepository;
  protected uniqueFields: (keyof Attribute)[] = ["name"];
  protected uniqueScope: (keyof Attribute)[] = ["type"];
  protected searchableFields = ["name"];
  protected shouldAttachFiles(): boolean {
    return false;
  }

  constructor(
    @inject(ATTRIBUTE_TYPES.AttributeRepository)
    repository: AttributeRepository,
  ) {
    super();
    this.repository = repository;
  }

  async validateBeforeUpdate(id: string, data: Partial<Attribute>, manager: EntityManager): Promise<void> {
    if (data.type === undefined) return;
    const current = await manager.findOne(Attribute, {
      where: { id },
      lock: { mode: "pessimistic_write" },
    });
    if (!current) throw new NotFoundError("Không tìm thấy thuộc tính");
    if (current.type !== AttributeTypeEnum.UNIT || current.type === data.type) return;

    const [ingredient, conversion, shoppingItem, fridgeItem] = await Promise.all([
      manager.findOne(Ingredient, {
        where: { baseUnitId: id }, select: { id: true }, withDeleted: true,
      }),
      manager.findOne(Unit, {
        where: { unitId: id }, select: { id: true }, withDeleted: true,
      }),
      manager.findOne(ShoppingListItem, {
        where: { unitId: id }, select: { id: true }, withDeleted: true,
      }),
      manager.findOne(FridgeItem, {
        where: { unitId: id }, select: { id: true }, withDeleted: true,
      }),
    ]);
    if (ingredient || conversion || shoppingItem || fridgeItem) {
      throw new ConflictError("Không thể đổi loại của đơn vị đã được sử dụng");
    }
  }
}
