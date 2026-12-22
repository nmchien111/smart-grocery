import { injectable, inject } from "inversify";
import { Request } from "express";
import { BaseService, IFindOptions } from "@/shared/base/BaseService";
import { HouseholdRepository } from "./household.repository";
import { Household } from "@/database/models/Household";
import { HouseholdMember } from "@/database/models/HouseholdMember";
import { User } from "@/database/models/User";
import { HouseholdMemberRoleEnum, HouseholdStatusEnum } from "@/shared/constants/enum";
import { DeepPartial, EntityManager, IsNull, QueryFailedError } from "typeorm";
import { HOUSEHOLD_TYPES } from "./household.types";
import { BadRequestError, ConflictError, ForbiddenError, InternalServerError, NotFoundError, UnauthorizedError } from "@/shared/types/errors";
import { withTransaction } from "@/shared/base/TransactionManager";
import DatabaseConfig from "@/config/database";
import { ApiResponse } from "@/shared/types/interfaces";
import { ApiResponseHandler } from "@/shared/utils/response.utils";
import { isSystemAdmin } from "@/shared/middleware/permission.middleware";
import { randomBytes } from "crypto";
import logger from "@/shared/utils/logger";

const INVITE_LIFETIME_MS = 24 * 60 * 60 * 1000;

interface HouseholdMemberDetails {
  id: string;
  name: string;
  role: HouseholdMemberRoleEnum;
  joinedAt: Date;
}

function handleInviteDatabaseError(error: unknown): never {
  if (error instanceof QueryFailedError) {
    logger.error("Household invite database error", { code: error.driverError?.code });
    throw new InternalServerError("Không thể xử lý lời mời");
  }
  throw error;
}

const publicHouseholdFields = {
  id: true,
  name: true,
  code: true,
  note: true,
  status: true,
  isActive: true,
  createdById: true,
  createdAt: true,
  updatedAt: true,
} as const;

@injectable()
export class HouseholdService extends BaseService<Household> {
  protected repository: HouseholdRepository;
  protected uniqueFields: (keyof Household)[] = [];
  protected searchableFields = ["name", "code"];

  constructor(
    @inject(HOUSEHOLD_TYPES.HouseholdRepository)
    repository: HouseholdRepository,
  ) {
    super();
    this.repository = repository;
  }

  private getUserId(req?: Request): string {
    const userId = req?.user?.userId;
    if (!userId) throw new UnauthorizedError("Authentication required");
    return userId;
  }

  private async getCurrentHousehold(userId: string, manager?: EntityManager): Promise<Household | null> {
    const members = (manager ?? DatabaseConfig.manager).getRepository(HouseholdMember);
    const member = await members.findOne({
      where: { userId, leftAt: IsNull(), deletedAt: IsNull() },
      relations: { household: true },
      select: { id: true, role: true, household: publicHouseholdFields },
    });
    return member?.household
      ? Object.assign(member.household, { currentMemberRole: member.role })
      : null;
  }

  async findCurrent(req: Request): Promise<Household | null> {
    return this.getCurrentHousehold(this.getUserId(req));
  }

  async findMembers(householdId: string, req: Request, manager = DatabaseConfig.manager): Promise<HouseholdMemberDetails[]> {
    const userId = this.getUserId(req);
    const members = manager.getRepository(HouseholdMember);
    if (isSystemAdmin(req.user)) {
      const household = await manager.getRepository(Household).findOne({
        where: { id: householdId, deletedAt: IsNull() },
        select: { id: true },
      });
      if (!household) throw new NotFoundError("Không tìm thấy gia đình");
    } else {
      const membership = await members.findOne({
        where: { householdId, userId, leftAt: IsNull(), deletedAt: IsNull(), household: { id: householdId, deletedAt: IsNull() } },
        select: { id: true },
      });
      if (!membership) throw new ForbiddenError("Bạn không thuộc gia đình này");
    }

    const records = await members.createQueryBuilder("member")
      .innerJoin("member.user", "user")
      .innerJoin("member.household", "household")
      .select(["member.id", "member.role", "member.joinedAt", "user.id", "user.name"])
      .where("member.householdId = :householdId", { householdId })
      .andWhere("member.leftAt IS NULL")
      .andWhere("member.deletedAt IS NULL")
      .andWhere("household.deletedAt IS NULL")
      .orderBy("member.joinedAt", "ASC")
      .addOrderBy("member.id", "ASC")
      .getMany();

    return records.map((member) => {
      if (!member.user) throw new InternalServerError("Không thể tải thông tin thành viên");
      return {
        id: member.id,
        name: member.user.name,
        role: member.role,
        joinedAt: member.joinedAt,
      };
    });
  }

  private async lockOwnerHousehold(
    manager: EntityManager,
    householdId: string,
    userId: string,
  ): Promise<Household> {
    const member = await manager.getRepository(HouseholdMember).findOne({
      where: { userId, householdId, leftAt: IsNull(), deletedAt: IsNull() },
      lock: { mode: "pessimistic_write" },
    });
    if (!member || member.role !== HouseholdMemberRoleEnum.OWNER) {
      throw new ForbiddenError("Chỉ chủ hộ mới được quản lý mã mời");
    }

    const household = await manager.getRepository(Household).findOne({
      where: { id: householdId, status: HouseholdStatusEnum.ACTIVE, isActive: true, deletedAt: IsNull() },
      lock: { mode: "pessimistic_write" },
    });
    if (!household) throw new BadRequestError("Hộ gia đình không hoạt động");
    return household;
  }

  async createInviteCode(householdId: string, req: Request): Promise<{ inviteCode: string; inviteExpiresAt: Date }> {
    const userId = this.getUserId(req);
    try {
      return await withTransaction(async (manager) => {
        const household = await this.lockOwnerHousehold(manager, householdId, userId);
        const inviteCode = randomBytes(16).toString("hex");
        const inviteExpiresAt = new Date(Date.now() + INVITE_LIFETIME_MS);
        await manager.getRepository(Household).update(household.id, {
          inviteCode, inviteExpiresAt, updaterId: userId,
        });
        return { inviteCode, inviteExpiresAt };
      });
    } catch (error) {
      return handleInviteDatabaseError(error);
    }
  }

  async revokeInviteCode(householdId: string, req: Request): Promise<void> {
    const userId = this.getUserId(req);
    await withTransaction(async (manager) => {
      const household = await this.lockOwnerHousehold(manager, householdId, userId);
      await manager.getRepository(Household).update(household.id, {
        inviteCode: null, inviteExpiresAt: null, updaterId: userId,
      });
    });
  }

  async joinByInvite(inviteCode: string, req: Request): Promise<{ id: string; name: string; currentMemberRole: HouseholdMemberRoleEnum }> {
    const userId = this.getUserId(req);
    try {
      return await withTransaction(async (manager) => {
        const user = await manager.getRepository(User).findOne({
          where: { id: userId },
          lock: { mode: "pessimistic_write" },
        });
        if (!user || !user.isActive || !user.canLogin) {
          throw new UnauthorizedError("Tài khoản không khả dụng");
        }

        const members = manager.getRepository(HouseholdMember);
        const existing = await members.findOne({
          where: { userId, leftAt: IsNull(), deletedAt: IsNull() },
        });
        if (existing) throw new ConflictError("Bạn đã thuộc một hộ gia đình");

        const household = await manager.getRepository(Household).findOne({
          where: {
            inviteCode, status: HouseholdStatusEnum.ACTIVE,
            isActive: true, deletedAt: IsNull(),
          },
          lock: { mode: "pessimistic_write" },
        });
        if (!household?.inviteExpiresAt || household.inviteExpiresAt.getTime() <= Date.now()) {
          throw new BadRequestError("Mã mời không hợp lệ hoặc đã hết hạn");
        }

        await members.save(members.create({
          householdId: household.id,
          userId,
          role: HouseholdMemberRoleEnum.MEMBER,
          creatorId: userId,
        }));
        return { id: household.id, name: household.name, currentMemberRole: HouseholdMemberRoleEnum.MEMBER };
      });
    } catch (error) {
      if (
        error instanceof QueryFailedError &&
        error.driverError?.code === "23505" &&
        (error.driverError?.constraint === "uq_hm_active_user" ||
          error.driverError?.constraint === "uq_hm_active_household_user")
      ) {
        throw new ConflictError("Bạn đã thuộc một hộ gia đình");
      }
      return handleInviteDatabaseError(error);
    }
  }

  async findAllWithPagination(
    options: IFindOptions<Household>,
    manager?: EntityManager,
    req?: Request,
  ): Promise<ApiResponse<Household[]>> {
    const userId = this.getUserId(req);
    if (isSystemAdmin(req?.user)) {
      const page = Math.max(1, Number(options.page) || 1);
      const size = Math.max(1, Number(options.size) || 20);
      const query = (manager ?? DatabaseConfig.manager)
        .getRepository(Household)
        .createQueryBuilder("household")
        .select(Object.keys(publicHouseholdFields).map((field) => `household.${field}`));
      if (options.keyword?.trim()) {
        query.andWhere("(household.name ILIKE :keyword OR household.code ILIKE :keyword)", {
          keyword: `%${options.keyword.trim()}%`,
        });
      }
      if (options.status) {
        query.andWhere("household.status = :status", { status: options.status });
      }
      const [data, total] = await query
        .orderBy("household.createdAt", "DESC")
        .skip((page - 1) * size)
        .take(size)
        .getManyAndCount();
      return ApiResponseHandler.getSuccess("OK", data, {
        totalRecords: total, size, currentPage: page, totalPages: Math.ceil(total / size),
      });
    }
    const household = await this.getCurrentHousehold(userId, manager);
    const keyword = options.keyword?.trim().toLocaleLowerCase();
    const matches = household &&
      (!options.status || household.status === options.status) &&
      (!keyword || [household.name, household.code].some((value) => value?.toLocaleLowerCase().includes(keyword)));
    const total = matches ? 1 : 0;
    const page = Math.max(1, Number(options.page) || 1);
    const size = Math.max(1, Number(options.size) || 20);
    return ApiResponseHandler.getSuccess("OK", matches && page === 1 ? [household] : [], {
      totalRecords: total,
      size,
      currentPage: page,
      totalPages: Math.ceil(total / size),
    });
  }

  async findById(id: string, req?: Request): Promise<Household | null> {
    const userId = this.getUserId(req);
    if (isSystemAdmin(req?.user)) {
      return DatabaseConfig.manager.getRepository(Household).findOne({
        where: { id, deletedAt: IsNull() },
        select: publicHouseholdFields,
      });
    }
    const household = await this.getCurrentHousehold(userId);
    return household?.id === id ? household : null;
  }

  async update(id: string, data: Partial<Household>, manager?: EntityManager, req?: Request): Promise<Household | null> {
    const userId = this.getUserId(req);
    const updateInTransaction = async (transaction: EntityManager): Promise<Household | null> => {
      const admin = isSystemAdmin(req?.user);
      if (!admin) {
        const members = transaction.getRepository(HouseholdMember);
        const member = await members.findOne({
          where: { userId, householdId: id, leftAt: IsNull(), deletedAt: IsNull() },
          lock: { mode: "pessimistic_write" },
        });
        if (!member) return null;
        if (member.role !== HouseholdMemberRoleEnum.OWNER) {
          throw new ForbiddenError("Only the household owner can update it");
        }
      }
      const households = transaction.getRepository(Household);
      const household = await households.findOne({
        where: { id, status: HouseholdStatusEnum.ACTIVE, deletedAt: IsNull() },
        select: publicHouseholdFields,
      });
      if (!household) return null;
      if (data.name !== undefined) household.name = data.name;
      if (data.code !== undefined) household.code = data.code;
      if (data.note !== undefined) household.note = data.note;
      await households.update(id, {
        name: household.name,
        code: household.code,
        note: household.note,
        updaterId: userId,
      });
      return admin ? household : this.getCurrentHousehold(userId, transaction);
    };
    return manager ? updateInTransaction(manager) : withTransaction(updateInTransaction);
  }

  async create(data: DeepPartial<Household>, manager?: EntityManager, req?: Request): Promise<Household> {
    const userId = this.getUserId(req);
    if (typeof data.name !== "string" || !data.name.trim()) {
      throw new BadRequestError("Household name is required");
    }
    const name = data.name.trim();

    const createInTransaction = async (transaction: EntityManager): Promise<Household> => {
      const users = transaction.getRepository(User);
      const user = await users.findOne({
        where: { id: userId },
        lock: { mode: "pessimistic_write" },
      });
      if (!user) throw new UnauthorizedError("User not found");

      const members = transaction.getRepository(HouseholdMember);
      const existing = await members.findOne({
        where: { userId, leftAt: IsNull(), deletedAt: IsNull() },
      });
      if (existing) throw new ConflictError("User already belongs to a household");

      const households = transaction.getRepository(Household);
      const household = await households.save(
        households.create({
          name,
          code: data.code,
          note: data.note,
          createdById: userId,
          lastOwnerId: userId,
          creatorId: userId,
        }),
      );
      await members.save(
        members.create({
          householdId: household.id,
          userId,
          role: HouseholdMemberRoleEnum.OWNER,
          creatorId: userId,
        }),
      );
      return household;
    };

    try {
      return manager
        ? await createInTransaction(manager)
        : await withTransaction(createInTransaction);
    } catch (error) {
      if (
        error instanceof QueryFailedError &&
        error.driverError?.code === "23505" &&
        error.driverError?.constraint === "uq_hm_active_user"
      ) {
        throw new ConflictError("User already belongs to a household");
      }
      throw error;
    }
  }
}
