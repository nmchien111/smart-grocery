import { Household } from "@/database/models/Household";
import { HouseholdMember } from "@/database/models/HouseholdMember";
import { ShoppingList } from "@/database/models/ShoppingList";
import { HouseholdStatusEnum } from "@/shared/constants/enum";
import { ForbiddenError, NotFoundError, UnauthorizedError } from "@/shared/types/errors";
import { Request } from "express";
import { EntityManager, IsNull } from "typeorm";

export function getShoppingUserId(req: Request): string {
  if (!req.user?.userId) throw new UnauthorizedError();
  return req.user.userId;
}

export async function getShoppingHouseholdId(
  manager: EntityManager,
  userId: string,
  lock = false,
): Promise<string> {
  const member = await manager.findOne(HouseholdMember, {
    where: { userId, leftAt: IsNull(), deletedAt: IsNull() },
    select: { id: true, householdId: true },
    ...(lock ? { lock: { mode: "pessimistic_read" as const } } : {}),
  });
  if (!member) throw new ForbiddenError("Bạn không thuộc hộ gia đình nào");
  const household = await manager.findOne(Household, {
    where: {
      id: member.householdId,
      isActive: true,
      status: HouseholdStatusEnum.ACTIVE,
      deletedAt: IsNull(),
    },
    select: { id: true },
  });
  if (!household) throw new ForbiddenError("Hộ gia đình không hoạt động");
  return household.id;
}

export async function getShoppingListForUser(
  manager: EntityManager,
  listId: string,
  userId: string,
  lock = false,
): Promise<ShoppingList> {
  const householdId = await getShoppingHouseholdId(manager, userId, lock);
  const list = await manager.findOne(ShoppingList, {
    where: { id: listId, householdId },
    ...(lock ? { lock: { mode: "pessimistic_write" as const } } : {}),
  });
  if (!list) throw new NotFoundError("Không tìm thấy danh sách mua sắm");
  return list;
}
