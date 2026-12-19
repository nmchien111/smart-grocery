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
import { BadRequestError, ConflictError, ForbiddenError, UnauthorizedError } from "@/shared/types/errors";
import { withTransaction } from "@/shared/base/TransactionManager";
import DatabaseConfig from "@/config/database";
import { ApiResponse } from "@/shared/types/interfaces";
import { ApiResponseHandler } from "@/shared/utils/response.utils";
import { isSystemAdmin } from "@/shared/middleware/permission.middleware";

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
