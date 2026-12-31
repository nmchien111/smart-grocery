import Decimal from "decimal.js";
import { EntityManager } from "typeorm";
import { ShoppingList } from "@/database/models/ShoppingList";
import { ShoppingListItem } from "@/database/models/ShoppingListItem";
import { ShoppingListStatusEnum } from "@/shared/constants/enum";

export async function recalculateShoppingListTotal(
  manager: EntityManager,
  shoppingListId: string,
  updaterId?: string,
): Promise<string> {
  const raw = await manager
    .createQueryBuilder(ShoppingListItem, "item")
    .select(
      "COALESCE(SUM(CASE WHEN item.isPurchased THEN item.totalPrice ELSE 0 END), 0)",
      "total",
    )
    .addSelect("COUNT(*)::int", "totalCount")
    .addSelect(
      "COALESCE(SUM(CASE WHEN item.isPurchased THEN 1 ELSE 0 END), 0)::int",
      "purchasedCount",
    )
    .where("item.shoppingListId = :shoppingListId", { shoppingListId })
    .getRawOne<{
      total: string | number | null;
      totalCount: string | number | null;
      purchasedCount: string | number | null;
    }>();

  const total = new Decimal(raw?.total ?? 0).toDecimalPlaces(2).toFixed(2);
  const purchasedCount = Number(raw?.purchasedCount ?? 0);

  const currentList = await manager.findOne(ShoppingList, {
    where: { id: shoppingListId },
    select: { id: true, status: true },
  });

  const nextStatus =
    currentList?.status === ShoppingListStatusEnum.COMPLETED
      ? ShoppingListStatusEnum.COMPLETED
      : purchasedCount > 0
        ? ShoppingListStatusEnum.PARTIAL
        : ShoppingListStatusEnum.OPEN;

  await manager.update(ShoppingList, shoppingListId, {
    totalAmount: Number(total),
    status: nextStatus,
    ...(updaterId ? { updaterId } : {}),
  });

  return total;
}
