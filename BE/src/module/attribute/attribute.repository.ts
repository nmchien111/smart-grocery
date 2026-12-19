import { BaseRepository, IFindPaginationOptions } from "@/shared/base/BaseRepository";
import { SelectQueryBuilder } from "typeorm";
import { Attribute } from "@/database/models/Attribute";
import { AttributeRelations, AttributeSelectFull } from "./attribute.select";

export class AttributeRepository extends BaseRepository<Attribute> {
  protected entityClass = Attribute;
  protected selectedFields = AttributeSelectFull;
  protected relations = AttributeRelations;
  protected enableFileAttachment: boolean = false;

  protected async extendQueryBuilder(
    qb: SelectQueryBuilder<Attribute>,
    options: IFindPaginationOptions<Attribute>,
  ): Promise<void> {
    super.extendQueryBuilder?.(qb, options);
  }

  async getSnapshot(id?: string | null) {
    if (!id) return null;
    const attribute = await super.findById(id);
    if (!attribute) return null;

    return attribute;
  }
}
