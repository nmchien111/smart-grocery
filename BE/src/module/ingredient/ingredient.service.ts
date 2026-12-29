import { randomBytes } from "crypto";
import { inject, injectable } from "inversify";
import { Request } from "express";
import Decimal from "decimal.js";
import { DeepPartial, EntityManager, In } from "typeorm";
import { Attribute } from "@/database/models/Attribute";
import { Ingredient } from "@/database/models/Ingredient";
import { Unit } from "@/database/models/Unit";
import { FridgeItem } from "@/database/models/FridgeItem";
import { ShoppingListItem } from "@/database/models/ShoppingListItem";
import { RecipeIngredient } from "@/database/models/RecipeIngredient";
import { BaseService } from "@/shared/base/BaseService";
import { withTransaction } from "@/shared/base/TransactionManager";
import { AttributeTypeEnum } from "@/shared/constants/enum";
import { ConflictError, ValidationError } from "@/shared/types/errors";
import { IngredientRepository } from "./ingredient.repository";
import { INGREDIENT_TYPES } from "./ingredient.types";

type ConversionInput = { id?: string; unitId: string; conversionRate: string };

@injectable()
export class IngredientService extends BaseService<Ingredient> {
  protected repository: IngredientRepository;
  protected searchableFields = ["name"];

  constructor(@inject(INGREDIENT_TYPES.IngredientRepository) repository: IngredientRepository) {
    super();
    this.repository = repository;
  }

  async create(data: DeepPartial<Ingredient>, manager?: EntityManager, req?: Request): Promise<Ingredient> {
    if (!manager) return withTransaction((tx) => this.create(data, tx, req));
    const { units, ...ingredient } = data;
    await this.validateUnitAttributes(manager, ingredient.baseUnitId, units);
    await this.validateCategory(manager, ingredient.categoryId);
    if (units?.some((unit) => unit.id)) {
      throw new ValidationError("Không được cung cấp ID quy đổi khi tạo nguyên liệu");
    }
    const created = await super.create(ingredient, manager, req);
    if (units) await this.syncUnits(manager, created, units);
    const result = await this.repository.findById(created.id, false, manager);
    if (!result) throw new Error("Không thể đọc nguyên liệu vừa tạo");
    return result;
  }

  async update(id: string, data: Partial<Ingredient>, manager?: EntityManager, req?: Request): Promise<Ingredient | null> {
    if (!manager) return withTransaction((tx) => this.update(id, data, tx, req));
    const current = await manager.findOne(Ingredient, {
      where: { id },
      lock: { mode: "pessimistic_write" },
    });
    if (!current) return null;
    const { units, ...ingredient } = data;
    if (ingredient.baseUnitId && ingredient.baseUnitId !== current.baseUnitId) {
      throw new ConflictError("Không thể thay đổi đơn vị cơ sở của nguyên liệu đã tạo");
    }
    await this.validateUnitAttributes(manager, current.baseUnitId, units);
    await this.validateCategory(manager, ingredient.categoryId);
    const updated = Object.keys(ingredient).length > 0
      ? await super.update(id, ingredient, manager, req)
      : current;
    if (!updated) return null;
    if (units) await this.syncUnits(manager, current, units);
    return this.repository.findById(id, false, manager);
  }

  async validateBeforeDelete(data: Partial<Ingredient>, manager: EntityManager): Promise<void> {
    if (!data.id) throw new ValidationError("Thiếu ID nguyên liệu");
    const ingredient = await manager.findOne(Ingredient, {
      where: { id: data.id },
      lock: { mode: "pessimistic_write" },
    });
    if (!ingredient) throw new ConflictError("Nguyên liệu không còn tồn tại");
    if (await this.isReferenced(manager, data.id, "ingredients")) {
      throw new ConflictError("Không thể xóa nguyên liệu đang được sử dụng hoặc còn đơn vị quy đổi");
    }
  }

  private async validateCategory(manager: EntityManager, categoryId?: string | null): Promise<void> {
    if (!categoryId) return;
    const category = await manager.findOne(Attribute, {
      where: { id: categoryId, type: AttributeTypeEnum.PRODUCT_CATEGORY },
    });
    if (!category) throw new ValidationError("Danh mục không tồn tại hoặc không hợp lệ");
  }

  private async validateUnitAttributes(
    manager: EntityManager,
    baseUnitId: string | undefined,
    units?: DeepPartial<Unit>[],
  ): Promise<void> {
    if (!baseUnitId) throw new ValidationError("Cần chọn đơn vị cơ sở");
    const ids = [baseUnitId, ...(units || []).map((unit) => unit.unitId)];
    if (ids.some((id) => !id)) throw new ValidationError("Đơn vị quy đổi không hợp lệ");
    const unitIds = ids.filter((id): id is string => typeof id === "string");
    if (new Set(unitIds).size !== unitIds.length) {
      throw new ValidationError("Đơn vị quy đổi không được trùng nhau hoặc trùng đơn vị cơ sở");
    }
    for (const id of [...unitIds].sort()) {
      const attribute = await manager.findOne(Attribute, {
        where: { id, type: AttributeTypeEnum.UNIT },
        lock: { mode: "pessimistic_read" },
      });
      if (!attribute) {
        throw new ValidationError("Đơn vị không tồn tại hoặc không thuộc loại đơn vị tính");
      }
    }
  }

  private async syncUnits(manager: EntityManager, ingredient: Ingredient, input: DeepPartial<Unit>[]): Promise<void> {
    const units: ConversionInput[] = input.map((unit) => {
      if (typeof unit.unitId !== "string" || typeof unit.conversionRate !== "string") {
        throw new ValidationError("Quy đổi đơn vị không hợp lệ");
      }
      return { id: unit.id, unitId: unit.unitId, conversionRate: unit.conversionRate };
    });
    const existing = await manager.find(Unit, {
      where: { ingredientId: ingredient.id },
      lock: { mode: "pessimistic_write" },
    });
    const byId = new Map(existing.map((unit) => [unit.id, unit]));
    for (const item of units) {
      if (item.id && !byId.has(item.id)) {
        throw new ValidationError("Quy đổi không thuộc nguyên liệu này");
      }
    }

    const incomingIds = new Set(units.map((unit) => unit.id).filter(Boolean));
    for (const old of existing) {
      const next = units.find((unit) => unit.id === old.id);
      if (next && next.unitId !== old.unitId) {
        throw new ValidationError("Không thể đổi đơn vị của quy đổi đã tạo; hãy xóa và thêm lại");
      }
      if (!next || !new Decimal(next.conversionRate).equals(old.conversionRate)) {
        const [shoppingItem, fridgeItem, recipeItem] = old.unitId
          ? await Promise.all([
              manager.findOne(ShoppingListItem, {
                where: { ingredientId: ingredient.id, unitId: old.unitId },
                select: { id: true },
                withDeleted: true,
              }),
              manager.findOne(FridgeItem, {
                where: { ingredientId: ingredient.id, unitId: old.unitId },
                select: { id: true },
                withDeleted: true,
              }),
              manager.findOne(RecipeIngredient, {
                where: { ingredientId: ingredient.id, unitId: old.unitId },
                select: { id: true },
                withDeleted: true,
              }),
            ])
          : [null, null, null];
        if (shoppingItem || fridgeItem || recipeItem || await this.isReferenced(manager, old.id, "units")) {
          throw new ConflictError("Không thể sửa hoặc xóa quy đổi đã được sử dụng");
        }
      }
      if (!incomingIds.has(old.id)) await manager.softDelete(Unit, old.id);
    }

    const attributes = await manager.find(Attribute, {
      where: { id: In(units.map((unit) => unit.unitId)), type: AttributeTypeEnum.UNIT },
    });
    const byAttributeId = new Map(attributes.map((attribute) => [attribute.id, attribute]));
    for (const item of units) {
      const attribute = byAttributeId.get(item.unitId);
      if (!attribute) throw new ValidationError("Đơn vị quy đổi không hợp lệ");
      if (item.id) {
        await manager.update(Unit, item.id, { unitId: item.unitId, conversionRate: item.conversionRate });
      } else {
        if (attribute.name.length > 80) throw new ValidationError("Tên đơn vị không được vượt quá 80 ký tự");
        await manager.save(Unit, manager.create(Unit, {
          code: `IU-${randomBytes(10).toString("hex")}`,
          name: attribute.name,
          ingredientId: ingredient.id,
          unitId: item.unitId,
          conversionRate: item.conversionRate,
          conversionFactor: 1,
        }));
      }
    }
  }

  private async isReferenced(manager: EntityManager, id: string, target: "units" | "ingredients"): Promise<boolean> {
    const refs: { schema_name: string; table_name: string; column_name: string; column_count: number }[] =
      await manager.query(`
        SELECT ns.nspname AS schema_name, tbl.relname AS table_name,
               att.attname AS column_name, cardinality(con.conkey) AS column_count
        FROM pg_constraint con
        JOIN pg_class tbl ON tbl.oid = con.conrelid
        JOIN pg_namespace ns ON ns.oid = tbl.relnamespace
        JOIN pg_attribute att ON att.attrelid = tbl.oid AND att.attnum = con.conkey[1]
        WHERE con.contype = 'f' AND con.confrelid = to_regclass($1)
      `, [`public.${target}`]);
    for (const ref of refs) {
      if (ref.column_count !== 1) {
        throw new ConflictError("Không thể kiểm tra tham chiếu quy đổi phức hợp");
      }
      const escape = (name: string) => `"${name.replace(/"/g, '""')}"`;
      const [{ used }]: { used: boolean }[] = await manager.query(
        `SELECT EXISTS (SELECT 1 FROM ${escape(ref.schema_name)}.${escape(ref.table_name)} WHERE ${escape(ref.column_name)} = $1) AS used`,
        [id],
      );
      if (used) return true;
    }
    return false;
  }
}
