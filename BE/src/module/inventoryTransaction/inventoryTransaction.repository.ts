import { injectable } from "inversify";
import { SelectQueryBuilder } from "typeorm";
import { InventoryTransaction } from "@/database/models/InventoryTransaction";
import { BaseRepository, IFindPaginationOptions } from "@/shared/base/BaseRepository";
import dayjs from "dayjs";
import utc from "dayjs/plugin/utc";
import timezone from "dayjs/plugin/timezone";
import { InventoryTransactionQueryDto } from "./inventoryTransaction.validator";

dayjs.extend(utc);
dayjs.extend(timezone);

@injectable()
export class InventoryTransactionRepository extends BaseRepository<InventoryTransaction> {
  protected entityClass = InventoryTransaction;

  protected async extendQueryBuilder(
    qb: SelectQueryBuilder<InventoryTransaction>,
    options: IFindPaginationOptions<InventoryTransaction>,
  ): Promise<void> {
    const householdId: unknown = options.moreQuery?.householdId;
    if (typeof householdId !== "string" || !householdId) {
      throw new Error("Thiếu phạm vi gia đình khi truy vấn lịch sử kho");
    }

    qb.andWhere(`${qb.alias}.householdId = :householdId`, { householdId });
    const { fromDate, toDate } = options.moreQuery ?? {};
    if (fromDate) {
      qb.andWhere(`${qb.alias}.createdAt >= :fromDate`, { fromDate: `${fromDate} 00:00:00` });
    }
    if (toDate) {
      qb.andWhere(`${qb.alias}.createdAt < :toDate`, { toDate: `${toDate} 00:00:00` });
    }
  }

  private async scopedQuery(
    householdId: string,
    dates: Pick<InventoryTransactionQueryDto, "fromDate" | "toDate"> = {},
  ): Promise<SelectQueryBuilder<InventoryTransaction>> {
    const qb = this.getRepository()
      .createQueryBuilder("transaction")
      .leftJoin("transaction.ingredient", "ingredient")
      .leftJoin("transaction.unit", "unit")
      .leftJoin("transaction.actor", "actor")
      .select([
        "transaction.id",
        "transaction.householdId",
        "transaction.fridgeItemId",
        "transaction.ingredientId",
        "transaction.unitId",
        "transaction.transactionType",
        "transaction.wasteReason",
        "transaction.quantityBefore",
        "transaction.quantityDelta",
        "transaction.quantityAfter",
        "transaction.unitCost",
        "transaction.valueDelta",
        "transaction.referenceType",
        "transaction.referenceId",
        "transaction.referenceDetailId",
        "transaction.actorId",
        "transaction.note",
        "transaction.createdAt",
        "transaction.updatedAt",
        "ingredient.id",
        "ingredient.name",
        "unit.id",
        "unit.name",
        "actor.id",
        "actor.name",
      ])
      // Read the timezone-less value before the PostgreSQL driver interprets it in the server timezone.
      .addSelect("CAST(transaction.createdAt AS text)", "local_created_at");
    await this.extendQueryBuilder(qb, { moreQuery: { householdId, ...dates } });
    return qb;
  }

  private async readTransactions(qb: SelectQueryBuilder<InventoryTransaction>) {
    const { entities, raw } = await qb.getRawAndEntities<{ transaction_id: string; local_created_at: string }>();
    const timestamps = new Map(raw.map((row) => [row.transaction_id, row.local_created_at]));
    for (const entity of entities) {
      const timestamp = timestamps.get(entity.id);
      if (!timestamp) throw new Error("Thiếu thời gian biến động kho");
      const date = dayjs.tz(timestamp, "Asia/Ho_Chi_Minh");
      if (!date.isValid()) throw new Error("Thời gian biến động kho không hợp lệ");
      entity.createdAt = date.toDate();
    }
    return entities;
  }

  async listForHousehold(householdId: string, query: InventoryTransactionQueryDto) {
    const { page, size, fromDate, toDate } = query;
    const qb = await this.scopedQuery(householdId, { fromDate, toDate });
    const totalRecords = await qb.getCount();
    const data = await this.readTransactions(qb
      .orderBy("transaction.createdAt", "DESC")
      .addOrderBy("transaction.id", "DESC")
      .skip((page - 1) * size)
      .take(size));
    return { data, totalRecords };
  }

  async getForHousehold(householdId: string, id: string) {
    const qb = await this.scopedQuery(householdId);
    const transactions = await this.readTransactions(qb.andWhere("transaction.id = :id", { id }));
    return transactions[0] ?? null;
  }
}
