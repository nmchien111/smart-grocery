import { injectable, inject } from "inversify";
import { Request } from "express";
import { BaseService, IFindOptions } from "@/shared/base/BaseService";
import { HouseholdRepository } from "./household.repository";
import { Household } from "@/database/models/Household";
import { HouseholdMember } from "@/database/models/HouseholdMember";
import { HouseholdLeaveRequest } from "@/database/models/HouseholdLeaveRequest";
import { User } from "@/database/models/User";
import { Role, RoleCodeEnum, RoleTypeEnum } from "@/database/models/Role";
import {
  HouseholdMemberRoleEnum,
  HouseholdLeaveRequestStatusEnum,
  HouseholdStatusEnum,
} from "@/shared/constants/enum";
import { DeepPartial, EntityManager, IsNull, QueryFailedError } from "typeorm";
import { HOUSEHOLD_TYPES } from "./household.types";
import {
  BadRequestError,
  ConflictError,
  ForbiddenError,
  InternalServerError,
  NotFoundError,
  UnauthorizedError,
} from "@/shared/types/errors";
import { withTransaction } from "@/shared/base/TransactionManager";
import DatabaseConfig from "@/config/database";
import { ApiResponse } from "@/shared/types/interfaces";
import { ApiResponseHandler } from "@/shared/utils/response.utils";
import { isSystemAdmin } from "@/shared/middleware/permission.middleware";
import { randomBytes } from "crypto";
import logger from "@/shared/utils/logger";
import { findHouseholdRole } from "@/module/permission/householdRoles";

const INVITE_LIFETIME_MS = 24 * 60 * 60 * 1000;

interface HouseholdMemberDetails {
  id: string;
  name: string;
  role: HouseholdMemberRoleEnum;
  joinedAt: Date;
}

interface PendingLeaveRequestDetails {
  id: string;
  memberId: string;
  userId: string;
  name: string;
  createdAt: Date;
}

function handleInviteDatabaseError(error: unknown): never {
  if (error instanceof QueryFailedError) {
    logger.error("Household invite database error", {
      code: error.driverError?.code,
    });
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

  private async getUserRole(
    manager: EntityManager,
    userId: string,
    withLock = false,
  ): Promise<{ user: User; role: Role | null }> {
    const user = await manager.getRepository(User).findOne({
      where: { id: userId },
      ...(withLock ? { lock: { mode: "pessimistic_write" } } : {}),
    });
    if (!user) throw new UnauthorizedError("User not found");

    const role = user.roleId
      ? await manager.getRepository(Role).findOne({ where: { id: user.roleId } })
      : null;

    return { user, role };
  }

  private async getCurrentHousehold(
    userId: string,
    manager?: EntityManager,
  ): Promise<Household | null> {
    const members = (manager ?? DatabaseConfig.manager).getRepository(HouseholdMember);
    const member = await members.findOne({
      where: { userId, leftAt: IsNull(), deletedAt: IsNull() },
      relations: { household: true },
      select: { id: true, role: true, household: publicHouseholdFields },
    });
    if (!member?.household) return null;

    return Object.assign(member.household, {
      currentMemberRole: member.role,
    });
  }

  async findCurrent(req: Request): Promise<Household | null> {
    return this.getCurrentHousehold(this.getUserId(req));
  }

  async findMembers(
    householdId: string,
    req: Request,
    manager = DatabaseConfig.manager,
  ): Promise<HouseholdMemberDetails[]> {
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
        where: {
          householdId,
          userId,
          leftAt: IsNull(),
          deletedAt: IsNull(),
          household: { id: householdId, deletedAt: IsNull() },
        },
        select: { id: true },
      });
      if (!membership) throw new ForbiddenError("Bạn không thuộc gia đình này");
    }

    const records = await members
      .createQueryBuilder("member")
      .innerJoin("member.user", "user")
      .innerJoin("member.household", "household")
      .select([
        "member.id",
        "member.role",
        "member.joinedAt",
        "user.id",
        "user.name",
      ])
      .where("member.householdId = :householdId", { householdId })
      .andWhere("member.leftAt IS NULL")
      .andWhere("member.deletedAt IS NULL")
      .andWhere("household.deletedAt IS NULL")
      .orderBy("member.joinedAt", "ASC")
      .addOrderBy("member.id", "ASC")
      .getMany();

    return records.map((member) => {
      if (!member.user) {
        throw new InternalServerError("Không thể tải thông tin thành viên");
      }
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
    req?: Request,
  ): Promise<Household> {
    const { role } = await this.getUserRole(manager, userId, true);
    const isSystem = isSystemAdmin(req?.user) || role?.type === RoleTypeEnum.SYSTEM;

    if (!isSystem) {
      const member = await manager.getRepository(HouseholdMember).findOne({
        where: { userId, householdId, leftAt: IsNull(), deletedAt: IsNull() },
        lock: { mode: "pessimistic_write" },
      });
      if (!member || member.role !== HouseholdMemberRoleEnum.OWNER) {
        throw new ForbiddenError("Chỉ chủ hộ mới được quản lý mã mời");
      }
    }

    const household = await manager.getRepository(Household).findOne({
      where: {
        id: householdId,
        status: HouseholdStatusEnum.ACTIVE,
        isActive: true,
        deletedAt: IsNull(),
      },
      lock: { mode: "pessimistic_write" },
    });
    if (!household) throw new BadRequestError("Hộ gia đình không hoạt động");
    return household;
  }

  async createInviteCode(
    householdId: string,
    req: Request,
  ): Promise<{ inviteCode: string; inviteExpiresAt: Date }> {
    const userId = this.getUserId(req);
    try {
      return await withTransaction(async (manager) => {
        const household = await this.lockOwnerHousehold(
          manager,
          householdId,
          userId,
          req,
        );
        const inviteCode = randomBytes(16).toString("hex");
        const inviteExpiresAt = new Date(Date.now() + INVITE_LIFETIME_MS);
        await manager.getRepository(Household).update(household.id, {
          inviteCode,
          inviteExpiresAt,
          updaterId: userId,
        });
        return { inviteCode, inviteExpiresAt };
      });
    } catch (error) {
      return handleInviteDatabaseError(error);
    }
  }

  async getInviteCode(
    householdId: string,
    req: Request,
  ): Promise<{ inviteCode: string; inviteExpiresAt: Date } | null> {
    const userId = this.getUserId(req);
    return withTransaction(async (manager) => {
      const { inviteCode, inviteExpiresAt } = await this.lockOwnerHousehold(
        manager,
        householdId,
        userId,
        req,
      );
      if (!inviteCode || !inviteExpiresAt || inviteExpiresAt.getTime() <= Date.now()) {
        return null;
      }
      return { inviteCode, inviteExpiresAt };
    });
  }

  async revokeInviteCode(householdId: string, req: Request): Promise<void> {
    const userId = this.getUserId(req);
    await withTransaction(async (manager) => {
      const household = await this.lockOwnerHousehold(
        manager,
        householdId,
        userId,
        req,
      );
      await manager.getRepository(Household).update(household.id, {
        inviteCode: null,
        inviteExpiresAt: null,
        updaterId: userId,
      });
    });
  }

  private async lockActiveHousehold(
    manager: EntityManager,
    householdId: string,
  ): Promise<void> {
    const household = await manager.getRepository(Household).findOne({
      where: {
        id: householdId,
        status: HouseholdStatusEnum.ACTIVE,
        isActive: true,
        deletedAt: IsNull(),
      },
      lock: { mode: "pessimistic_write" },
    });
    if (!household) throw new BadRequestError("Hộ gia đình không hoạt động");
  }

  private async lockOwnerAndMember(
    manager: EntityManager,
    householdId: string,
    ownerUserId: string,
    targetMemberId: string,
  ): Promise<{
    owner: HouseholdMember;
    target: HouseholdMember;
    ownerUser: User;
    ownerRole: Role | null;
    targetUser: User;
    targetRole: Role | null;
  }> {
    const members = manager.getRepository(HouseholdMember);
    const active = { householdId, leftAt: IsNull(), deletedAt: IsNull() };
    const ownerSnapshot = await members.findOne({
      where: { ...active, userId: ownerUserId },
    });
    if (!ownerSnapshot || ownerSnapshot.role !== HouseholdMemberRoleEnum.OWNER) {
      throw new ForbiddenError("Chỉ chủ hộ mới được thực hiện thao tác này");
    }

    const targetSnapshot = await members.findOne({
      where: { ...active, id: targetMemberId },
    });
    if (!targetSnapshot) throw new NotFoundError("Không tìm thấy thành viên");
    if (targetSnapshot.userId === ownerUserId) {
      throw new BadRequestError("Không thể chọn chính chủ hộ");
    }

    // Keep a consistent lock order for operations involving two members.
    const users = new Map<string, { user: User; role: Role | null }>();
    for (const id of [ownerUserId, targetSnapshot.userId].sort()) {
      users.set(id, await this.getUserRole(manager, id, true));
    }

    const lockedMembers = new Map<string, HouseholdMember>();
    for (const id of [ownerSnapshot.id, targetSnapshot.id].sort()) {
      const member = await members.findOne({
        where: { ...active, id },
        lock: { mode: "pessimistic_write" },
      });
      if (!member) throw new ConflictError("Thành viên không còn hoạt động");
      lockedMembers.set(id, member);
    }
    const owner = lockedMembers.get(ownerSnapshot.id);
    const target = lockedMembers.get(targetSnapshot.id);
    const ownerAccount = users.get(ownerUserId);
    const targetAccount = users.get(targetSnapshot.userId);
    if (
      !owner || !target || !ownerAccount || !targetAccount ||
      owner.userId !== ownerUserId || target.userId !== targetSnapshot.userId ||
      owner.role !== HouseholdMemberRoleEnum.OWNER
    ) {
      throw new ConflictError("Vai trò thành viên đã thay đổi");
    }
    if (!ownerAccount.user.isActive || !ownerAccount.user.canLogin) {
      throw new UnauthorizedError("Tài khoản không khả dụng");
    }
    await this.lockActiveHousehold(manager, householdId);
    return {
      owner,
      target,
      ownerUser: ownerAccount.user,
      ownerRole: ownerAccount.role,
      targetUser: targetAccount.user,
      targetRole: targetAccount.role,
    };
  }

  async createLeaveRequest(
    householdId: string,
    req: Request,
  ): Promise<HouseholdLeaveRequest> {
    const userId = this.getUserId(req);
    try {
      return await withTransaction(async (manager) => {
        const { user } = await this.getUserRole(manager, userId, true);
        if (!user.isActive || !user.canLogin) {
          throw new UnauthorizedError("Tài khoản không khả dụng");
        }
        const member = await manager.getRepository(HouseholdMember).findOne({
          where: { householdId, userId, leftAt: IsNull(), deletedAt: IsNull() },
          lock: { mode: "pessimistic_write" },
        });
        if (!member) throw new ForbiddenError("Bạn không thuộc gia đình này");
        if (member.role === HouseholdMemberRoleEnum.OWNER) {
          throw new ConflictError("Chủ hộ cần chuyển quyền trước khi yêu cầu rời gia đình");
        }
        await this.lockActiveHousehold(manager, householdId);

        const requests = manager.getRepository(HouseholdLeaveRequest);
        const pending = await requests.findOne({
          where: {
            memberId: member.id,
            status: HouseholdLeaveRequestStatusEnum.PENDING,
            deletedAt: IsNull(),
          },
        });
        if (pending) throw new ConflictError("Bạn đã có yêu cầu rời gia đình đang chờ duyệt");
        return requests.save(requests.create({
          memberId: member.id,
          status: HouseholdLeaveRequestStatusEnum.PENDING,
          decidedById: null,
          decidedAt: null,
          creatorId: userId,
        }));
      });
    } catch (error) {
      if (
        error instanceof QueryFailedError &&
        error.driverError?.code === "23505" &&
        error.driverError?.constraint === "uq_household_leave_request_pending"
      ) {
        throw new ConflictError("Bạn đã có yêu cầu rời gia đình đang chờ duyệt");
      }
      throw error;
    }
  }

  async findPendingLeaveRequests(
    householdId: string,
    req: Request,
    manager = DatabaseConfig.manager,
  ): Promise<PendingLeaveRequestDetails[]> {
    const userId = this.getUserId(req);
    const members = manager.getRepository(HouseholdMember);
    const owner = await members.findOne({
      where: {
        householdId,
        userId,
        role: HouseholdMemberRoleEnum.OWNER,
        leftAt: IsNull(),
        deletedAt: IsNull(),
        household: {
          id: householdId,
          status: HouseholdStatusEnum.ACTIVE,
          isActive: true,
          deletedAt: IsNull(),
        },
      },
      select: { id: true },
    });
    if (!owner) throw new ForbiddenError("Chỉ chủ hộ mới được xem yêu cầu rời gia đình");

    const records = await manager.getRepository(HouseholdLeaveRequest)
      .createQueryBuilder("request")
      .innerJoinAndSelect("request.member", "member")
      .innerJoinAndSelect("member.user", "user")
      .select([
        "request.id", "request.memberId", "request.createdAt",
        "member.id", "member.userId", "user.id", "user.name",
      ])
      .where("member.householdId = :householdId", { householdId })
      .andWhere("member.leftAt IS NULL")
      .andWhere("member.deletedAt IS NULL")
      .andWhere("request.status = :status", { status: HouseholdLeaveRequestStatusEnum.PENDING })
      .andWhere("request.deletedAt IS NULL")
      .orderBy("request.createdAt", "ASC")
      .addOrderBy("request.id", "ASC")
      .getMany();

    return records.map((request) => {
      if (!request.member?.user) {
        throw new InternalServerError("Không thể tải thông tin thành viên");
      }
      return {
        id: request.id,
        memberId: request.memberId,
        userId: request.member.userId,
        name: request.member.user.name,
        createdAt: request.createdAt,
      };
    });
  }

  async findMyLeaveRequest(
    householdId: string,
    req: Request,
    manager = DatabaseConfig.manager,
  ): Promise<HouseholdLeaveRequest | null> {
    const userId = this.getUserId(req);
    const member = await manager.getRepository(HouseholdMember).findOne({
      where: { householdId, userId, leftAt: IsNull(), deletedAt: IsNull() },
      select: { id: true },
    });
    if (!member) throw new ForbiddenError("Bạn không thuộc gia đình này");
    return manager.getRepository(HouseholdLeaveRequest).findOne({
      where: { memberId: member.id, deletedAt: IsNull() },
      order: { createdAt: "DESC", id: "DESC" },
    });
  }

  async decideLeaveRequest(
    householdId: string,
    requestId: string,
    decision: HouseholdLeaveRequestStatusEnum.APPROVED | HouseholdLeaveRequestStatusEnum.REJECTED,
    req: Request,
  ): Promise<HouseholdLeaveRequest> {
    const userId = this.getUserId(req);
    if (
      decision !== HouseholdLeaveRequestStatusEnum.APPROVED &&
      decision !== HouseholdLeaveRequestStatusEnum.REJECTED
    ) {
      throw new BadRequestError("Quyết định không hợp lệ");
    }

    return withTransaction(async (manager) => {
      const owner = await manager.getRepository(HouseholdMember).findOne({
        where: {
          householdId,
          userId,
          role: HouseholdMemberRoleEnum.OWNER,
          leftAt: IsNull(),
          deletedAt: IsNull(),
        },
        select: { id: true },
      });
      if (!owner) throw new ForbiddenError("Chỉ chủ hộ mới được xử lý yêu cầu");
      const requests = manager.getRepository(HouseholdLeaveRequest);
      const snapshot = await requests.findOne({
        where: { id: requestId, deletedAt: IsNull() },
        select: { id: true, memberId: true },
      });
      if (!snapshot) throw new NotFoundError("Không tìm thấy yêu cầu");

      const { target, targetUser, targetRole } = await this.lockOwnerAndMember(
        manager, householdId, userId, snapshot.memberId,
      );
      const leaveRequest = await requests.findOne({
        where: { id: requestId, memberId: target.id, deletedAt: IsNull() },
        lock: { mode: "pessimistic_write" },
      });
      if (!leaveRequest) throw new NotFoundError("Không tìm thấy yêu cầu");
      if (leaveRequest.status !== HouseholdLeaveRequestStatusEnum.PENDING) {
        throw new ConflictError("Yêu cầu đã được xử lý");
      }
      if (target.role !== HouseholdMemberRoleEnum.MEMBER) {
        throw new ConflictError("Chủ hộ không thể rời gia đình");
      }

      const decidedAt = new Date();
      if (decision === HouseholdLeaveRequestStatusEnum.APPROVED) {
        const noHouseholdRole = isSystemAdmin({ username: targetUser.username, role: targetRole })
          ? null
          : await findHouseholdRole(manager, RoleCodeEnum.NO_HOUSEHOLD);
        await manager.getRepository(HouseholdMember).update(target.id, {
          leftAt: decidedAt,
          updaterId: userId,
        });
        if (noHouseholdRole) {
          await manager.getRepository(User).update(targetUser.id, { roleId: noHouseholdRole.id });
        }
      }
      await requests.update(leaveRequest.id, {
        status: decision,
        decidedAt,
        decidedById: userId,
        updaterId: userId,
      });
      return Object.assign(leaveRequest, { status: decision, decidedAt, decidedById: userId });
    });
  }

  async transferOwnership(
    householdId: string,
    targetMemberId: string,
    req: Request,
  ): Promise<void> {
    const userId = this.getUserId(req);
    await withTransaction(async (manager) => {
      const { owner, target, ownerUser, ownerRole, targetUser, targetRole } =
        await this.lockOwnerAndMember(manager, householdId, userId, targetMemberId);
      if (target.role !== HouseholdMemberRoleEnum.MEMBER || !targetUser.isActive || !targetUser.canLogin) {
        throw new ConflictError("Thành viên không đủ điều kiện nhận quyền chủ hộ");
      }
      const pending = await manager.getRepository(HouseholdLeaveRequest).findOne({
        where: {
          memberId: target.id,
          status: HouseholdLeaveRequestStatusEnum.PENDING,
          deletedAt: IsNull(),
        },
      });
      if (pending) throw new ConflictError("Thành viên đang có yêu cầu rời gia đình");

      const memberRole = isSystemAdmin({ username: ownerUser.username, role: ownerRole })
        ? null
        : await findHouseholdRole(manager, RoleCodeEnum.MEMBER);
      const newOwnerRole = isSystemAdmin({ username: targetUser.username, role: targetRole })
        ? null
        : await findHouseholdRole(manager, RoleCodeEnum.OWNER);
      const members = manager.getRepository(HouseholdMember);
      await members.update(owner.id, { role: HouseholdMemberRoleEnum.MEMBER, updaterId: userId });
      await members.update(target.id, { role: HouseholdMemberRoleEnum.OWNER, updaterId: userId });
      const users = manager.getRepository(User);
      if (memberRole) await users.update(userId, { roleId: memberRole.id });
      if (newOwnerRole) await users.update(targetUser.id, { roleId: newOwnerRole.id });
      await manager.getRepository(Household).update(householdId, {
        lastOwnerId: targetUser.id,
        updaterId: userId,
      });
    });
  }

  async joinByInvite(
    inviteCode: string,
    req: Request,
  ): Promise<{
    id: string;
    name: string;
    currentMemberRole: HouseholdMemberRoleEnum;
  }> {
    const userId = this.getUserId(req);
    try {
      return await withTransaction(async (manager) => {
        const { user, role: currentRole } = await this.getUserRole(
          manager,
          userId,
          true,
        );
        if (!user.isActive || !user.canLogin) {
          throw new UnauthorizedError("Tài khoản không khả dụng");
        }

        const members = manager.getRepository(HouseholdMember);
        const existing = await members.findOne({
          where: { userId, leftAt: IsNull(), deletedAt: IsNull() },
        });
        if (existing) throw new ConflictError("Bạn đã thuộc một hộ gia đình");

        const household = await manager.getRepository(Household).findOne({
          where: {
            inviteCode,
            status: HouseholdStatusEnum.ACTIVE,
            isActive: true,
            deletedAt: IsNull(),
          },
          lock: { mode: "pessimistic_write" },
        });
        if (
          !household?.inviteExpiresAt ||
          household.inviteExpiresAt.getTime() <= Date.now()
        ) {
          throw new BadRequestError("Mã mời không hợp lệ hoặc đã hết hạn");
        }

        const isSystem =
          isSystemAdmin(req.user) || currentRole?.type === RoleTypeEnum.SYSTEM;
        const memberRole = isSystem
          ? null
          : await findHouseholdRole(manager, RoleCodeEnum.MEMBER);

        await members.save(
          members.create({
            householdId: household.id,
            userId,
            role: HouseholdMemberRoleEnum.MEMBER,
            creatorId: userId,
          }),
        );

        if (memberRole) {
          await manager
            .getRepository(User)
            .update(user.id, { roleId: memberRole.id });
        }

        return {
          id: household.id,
          name: household.name,
          currentMemberRole: HouseholdMemberRoleEnum.MEMBER,
        };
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
        .select(
          Object.keys(publicHouseholdFields).map(
            (field) => `household.${field}`,
          ),
        );
      if (options.keyword?.trim()) {
        query.andWhere(
          "(household.name ILIKE :keyword OR household.code ILIKE :keyword)",
          { keyword: `%${options.keyword.trim()}%` },
        );
      }
      if (options.status) {
        query.andWhere("household.status = :status", {
          status: options.status,
        });
      }
      const [data, total] = await query
        .orderBy("household.createdAt", "DESC")
        .skip((page - 1) * size)
        .take(size)
        .getManyAndCount();
      return ApiResponseHandler.getSuccess("OK", data, {
        totalRecords: total,
        size,
        currentPage: page,
        totalPages: Math.ceil(total / size),
      });
    }
    const household = await this.getCurrentHousehold(userId, manager);
    const keyword = options.keyword?.trim().toLocaleLowerCase();
    const matches =
      household &&
      (!options.status || household.status === options.status) &&
      (!keyword ||
        [household.name, household.code].some((value) =>
          value?.toLocaleLowerCase().includes(keyword),
        ));
    const total = matches ? 1 : 0;
    const page = Math.max(1, Number(options.page) || 1);
    const size = Math.max(1, Number(options.size) || 20);
    return ApiResponseHandler.getSuccess(
      "OK",
      matches && page === 1 ? [household] : [],
      {
        totalRecords: total,
        size,
        currentPage: page,
        totalPages: Math.ceil(total / size),
      },
    );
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

  async update(
    id: string,
    data: Partial<Household>,
    manager?: EntityManager,
    req?: Request,
  ): Promise<Household | null> {
    const userId = this.getUserId(req);
    const updateInTransaction = async (
      transaction: EntityManager,
    ): Promise<Household | null> => {
      const { role } = await this.getUserRole(transaction, userId, true);
      const admin = isSystemAdmin(req?.user) || role?.type === RoleTypeEnum.SYSTEM;

      if (!admin) {
        const members = transaction.getRepository(HouseholdMember);
        const member = await members.findOne({
          where: {
            userId,
            householdId: id,
            leftAt: IsNull(),
            deletedAt: IsNull(),
          },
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

      const nextName = data.name !== undefined ? data.name : household.name;
      const nextCode = data.code !== undefined ? data.code : household.code;
      const nextNote = data.note !== undefined ? data.note : household.note;

      await households.update(id, {
        name: nextName,
        code: nextCode,
        note: nextNote,
        updaterId: userId,
      });

      const updated = Object.assign(household, {
        name: nextName,
        code: nextCode,
        note: nextNote,
      });
      return admin ? updated : this.getCurrentHousehold(userId, transaction);
    };
    return manager
      ? updateInTransaction(manager)
      : withTransaction(updateInTransaction);
  }

  async create(
    data: DeepPartial<Household>,
    manager?: EntityManager,
    req?: Request,
  ): Promise<Household> {
    const userId = this.getUserId(req);
    if (typeof data.name !== "string" || !data.name.trim()) {
      throw new BadRequestError("Household name is required");
    }
    const name = data.name.trim();

    const createInTransaction = async (
      transaction: EntityManager,
    ): Promise<Household> => {
      const { user, role: currentRole } = await this.getUserRole(
        transaction,
        userId,
        true,
      );
      if (!user.isActive || !user.canLogin) {
        throw new UnauthorizedError("Tài khoản không khả dụng");
      }

      const members = transaction.getRepository(HouseholdMember);
      const existing = await members.findOne({
        where: { userId, leftAt: IsNull(), deletedAt: IsNull() },
      });
      if (existing) {
        throw new ConflictError("User already belongs to a household");
      }

      const isSystem =
        isSystemAdmin(req?.user) || currentRole?.type === RoleTypeEnum.SYSTEM;
      const ownerRole = isSystem
        ? null
        : await findHouseholdRole(transaction, RoleCodeEnum.OWNER);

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

      if (ownerRole) {
        await transaction
          .getRepository(User)
          .update(user.id, { roleId: ownerRole.id });
      }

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