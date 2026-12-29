import "reflect-metadata";
import { describe, expect, it, jest, beforeEach } from "@jest/globals";
import { Request } from "express";
import { EntityManager, IsNull, QueryFailedError } from "typeorm";
import { Household } from "@/database/models/Household";
import { HouseholdMember } from "@/database/models/HouseholdMember";
import { HouseholdLeaveRequest } from "@/database/models/HouseholdLeaveRequest";
import { User } from "@/database/models/User";
import { Role, RoleCodeEnum, RoleTypeEnum } from "@/database/models/Role";
import { HouseholdLeaveRequestStatusEnum, HouseholdMemberRoleEnum } from "@/shared/constants/enum";
import { withTransaction } from "@/shared/base/TransactionManager";
import { HouseholdRepository } from "./household.repository";
import { HouseholdService } from "./household.service";
import { CreateHouseholdSchema, JoinHouseholdByInviteSchema, UpdateHouseholdSchema } from "./household.validator";

jest.mock("@/shared/base/TransactionManager", () => ({ withTransaction: jest.fn() }));
jest.mock("@/shared/utils/repositoryFactory", () => ({ RepositoryFactory: {} }));
jest.mock("@/shared/base/BaseRepository", () => ({ BaseRepository: class {} }));
jest.mock("@/shared/base/BaseService", () => ({ BaseService: class {} }));

const userId = "00000000-0000-4000-8000-000000000001";
const householdId = "00000000-0000-4000-8000-000000000002";
const request = { user: { userId, username: "test" } } as Request;
const systemRequest = {
  user: { userId, username: "staff", role: { type: RoleTypeEnum.SYSTEM } },
} as unknown as Request;

describe("HouseholdService", () => {
  const service = new HouseholdService(new HouseholdRepository());
  const users = {
    findOne: jest.fn<(options: unknown) => Promise<unknown>>(),
    update: jest.fn<(id: string, value: object) => Promise<unknown>>(),
  };
  const roles = {
    find: jest.fn<(options: unknown) => Promise<unknown[]>>(),
    findOne: jest.fn<(options: unknown) => Promise<unknown>>(),
  };
  const members = {
    findOne: jest.fn<(options: unknown) => Promise<unknown>>(),
    createQueryBuilder: jest.fn<() => unknown>(),
    create: jest.fn<(value: object) => object>((value) => value),
    save: jest.fn<(value: object) => Promise<object>>(async (value) => value),
  };
  const households = {
    create: jest.fn<(value: object) => object>((value) => value),
    save: jest.fn<(value: object) => Promise<object>>(async (value) => ({ id: householdId, ...value })),
    findOne: jest.fn<(options: unknown) => Promise<unknown>>(),
    update: jest.fn<(id: string, value: object) => Promise<unknown>>(),
  };
  const manager = {
    getRepository: (entity: unknown) => {
      if (entity === User) return users;
      if (entity === Role) return roles;
      if (entity === HouseholdMember) return members;
      if (entity === Household) return households;
      throw new Error("Unexpected repository");
    },
  } as unknown as EntityManager;

  beforeEach(() => {
    jest.clearAllMocks();
    users.findOne.mockResolvedValue({ id: userId, isActive: true, canLogin: true });
    roles.find.mockResolvedValue([{ id: "assigned-role" }]);
    roles.findOne.mockResolvedValue(null);
    members.findOne.mockResolvedValue(null);
    jest.mocked(withTransaction).mockImplementation(async (callback) => callback(manager));
  });

  describe("HouseholdService leave requests", () => {
    const service = new HouseholdService(new HouseholdRepository());
    const ownerId = "00000000-0000-4000-8000-000000000011";
    const memberUserId = "00000000-0000-4000-8000-000000000012";
    const ownerMemberId = "00000000-0000-4000-8000-000000000021";
    const memberId = "00000000-0000-4000-8000-000000000022";
    const requestId = "00000000-0000-4000-8000-000000000031";
    const ownerReq = { user: { userId: ownerId } } as Request;
    const memberReq = { user: { userId: memberUserId } } as Request;
    type Member = { id: string; userId: string; householdId: string; role: HouseholdMemberRoleEnum; leftAt: Date | null };
    type Account = { id: string; username: string; roleId: string | null; isActive: boolean; canLogin: boolean };
    type Leave = { id: string; memberId: string; status: HouseholdLeaveRequestStatusEnum; decidedById: string | null; decidedAt: Date | null };
    let memberRecords: Member[];
    let accounts: Account[];
    let leave: Leave | null;
    const roleRecords = [
      { id: "owner-role", code: RoleCodeEnum.OWNER, type: RoleTypeEnum.USER },
      { id: "member-role", code: RoleCodeEnum.MEMBER, type: RoleTypeEnum.USER },
      { id: "none-role", code: RoleCodeEnum.NO_HOUSEHOLD, type: RoleTypeEnum.USER },
      { id: "system-role", code: null, type: RoleTypeEnum.SYSTEM },
    ];
    const users = {
      findOne: jest.fn(async (options: { where: { id: string } }) =>
        accounts.find((account) => account.id === options.where.id) ?? null),
      update: jest.fn(async (id: string, value: Partial<Account>) => {
        const account = accounts.find((record) => record.id === id);
        if (account) Object.assign(account, value);
      }),
    };
    const roles = {
      findOne: jest.fn(async (options: { where: { id: string } }) =>
        roleRecords.find((role) => role.id === options.where.id) ?? null),
      find: jest.fn(async (options: { where: { code: RoleCodeEnum } }) =>
        roleRecords.filter((role) => role.code === options.where.code)),
    };
    const members = {
      findOne: jest.fn(async (options: { where: { id?: string; userId?: string; householdId?: string; role?: HouseholdMemberRoleEnum } }) =>
        memberRecords.find((member) =>
          !member.leftAt &&
          (!options.where.id || member.id === options.where.id) &&
          (!options.where.userId || member.userId === options.where.userId) &&
          (!options.where.householdId || member.householdId === options.where.householdId) &&
          (!options.where.role || member.role === options.where.role)) ?? null),
      update: jest.fn(async (id: string, value: Partial<Member>) => {
        const member = memberRecords.find((record) => record.id === id);
        if (member) Object.assign(member, value);
      }),
    };
    const requests = {
      findOne: jest.fn(async (options: { where: { id?: string; memberId?: string; status?: HouseholdLeaveRequestStatusEnum } }) =>
        leave &&
        (!options.where.id || leave.id === options.where.id) &&
        (!options.where.memberId || leave.memberId === options.where.memberId) &&
        (!options.where.status || leave.status === options.where.status) ? leave : null),
      create: jest.fn((value: object) => ({ id: requestId, ...value })),
      save: jest.fn(async (value: object) => {
        leave = value as Leave;
        return leave;
      }),
      update: jest.fn(async (id: string, value: Partial<Leave>) => {
        if (leave?.id === id) Object.assign(leave, value);
      }),
      createQueryBuilder: jest.fn<() => unknown>(),
    };
    const households = {
      findOne: jest.fn(async () => ({ id: householdId })),
      update: jest.fn(async (_id: string, _value: object) => {}),
    };
    const manager = {
      getRepository: (entity: unknown) => {
        if (entity === User) return users;
        if (entity === Role) return roles;
        if (entity === HouseholdMember) return members;
        if (entity === HouseholdLeaveRequest) return requests;
        if (entity === Household) return households;
        throw new Error("Unexpected repository");
      },
    } as unknown as EntityManager;

    beforeEach(() => {
      jest.clearAllMocks();
      memberRecords = [
        { id: ownerMemberId, userId: ownerId, householdId, role: HouseholdMemberRoleEnum.OWNER, leftAt: null },
        { id: memberId, userId: memberUserId, householdId, role: HouseholdMemberRoleEnum.MEMBER, leftAt: null },
      ];
      accounts = [
        { id: ownerId, username: "owner", roleId: "owner-role", isActive: true, canLogin: true },
        { id: memberUserId, username: "member", roleId: "member-role", isActive: true, canLogin: true },
      ];
      leave = null;
      jest.mocked(withTransaction).mockImplementation(async (callback) => callback(manager));
    });

    it("creates one pending request for an active member without changing their membership", async () => {
      const result = await service.createLeaveRequest(householdId, memberReq);
      expect(result).toMatchObject({ memberId, status: HouseholdLeaveRequestStatusEnum.PENDING, creatorId: memberUserId });
      expect(members.update).not.toHaveBeenCalled();
      expect(users.update).not.toHaveBeenCalled();
      await expect(service.createLeaveRequest(householdId, memberReq)).rejects.toMatchObject({ statusCode: 409 });
    });

    it("rejects owners and non-members when creating requests", async () => {
      await expect(service.createLeaveRequest(householdId, ownerReq)).rejects.toMatchObject({ statusCode: 409 });
      await expect(service.createLeaveRequest("other-household", memberReq)).rejects.toMatchObject({ statusCode: 403 });
      expect(requests.save).not.toHaveBeenCalled();
    });

    it("translates a concurrent pending-request unique violation", async () => {
      requests.save.mockRejectedValueOnce(new QueryFailedError(
        "INSERT", [], Object.assign(new Error("duplicate"), { code: "23505", constraint: "uq_household_leave_request_pending" }),
      ));
      await expect(service.createLeaveRequest(householdId, memberReq)).rejects.toMatchObject({ statusCode: 409 });
    });

    it("lets a member view only their own latest request", async () => {
      await service.createLeaveRequest(householdId, memberReq);
      expect(await service.findMyLeaveRequest(householdId, memberReq, manager)).toMatchObject({ memberId });
      expect(await service.findMyLeaveRequest(householdId, ownerReq, manager)).toBeNull();
      await expect(service.findMyLeaveRequest("other-household", memberReq, manager)).rejects.toMatchObject({ statusCode: 403 });
    });

    it("lets only the household owner list pending requests with limited member details", async () => {
      const query = {
        innerJoinAndSelect: jest.fn().mockReturnThis(),
        select: jest.fn().mockReturnThis(),
        where: jest.fn().mockReturnThis(),
        andWhere: jest.fn().mockReturnThis(),
        orderBy: jest.fn().mockReturnThis(),
        addOrderBy: jest.fn().mockReturnThis(),
        getMany: jest.fn<() => Promise<object[]>>().mockResolvedValue([{
          id: requestId, memberId, createdAt: new Date("2026-01-01"),
          member: { id: memberId, userId: memberUserId, user: { id: memberUserId, name: "Member", email: "private" } },
        }]),
      };
      requests.createQueryBuilder.mockReturnValue(query);
      await expect(service.findPendingLeaveRequests(householdId, memberReq, manager)).rejects.toMatchObject({ statusCode: 403 });
      expect(await service.findPendingLeaveRequests(householdId, ownerReq, manager)).toEqual([{
        id: requestId, memberId, userId: memberUserId, name: "Member", createdAt: new Date("2026-01-01"),
      }]);
      expect(query.where).toHaveBeenCalledWith("member.householdId = :householdId", { householdId });
    });

    it("approves once, ending membership and assigning the no-household role in the transaction", async () => {
      await service.createLeaveRequest(householdId, memberReq);
      const result = await service.decideLeaveRequest(householdId, requestId, HouseholdLeaveRequestStatusEnum.APPROVED, ownerReq);
      expect(result).toMatchObject({ status: HouseholdLeaveRequestStatusEnum.APPROVED, decidedById: ownerId, decidedAt: expect.any(Date) });
      expect(memberRecords[1].leftAt).toEqual(result.decidedAt);
      expect(accounts[1].roleId).toBe("none-role");
      expect(withTransaction).toHaveBeenCalledTimes(2);
      expect(requests.update).toHaveBeenCalledWith(requestId, expect.objectContaining({ status: HouseholdLeaveRequestStatusEnum.APPROVED }));
      await expect(service.decideLeaveRequest(householdId, requestId, HouseholdLeaveRequestStatusEnum.APPROVED, ownerReq)).rejects.toMatchObject({ statusCode: 404 });
    });

    it("rejects without changing membership or account role and prevents a second decision", async () => {
      await service.createLeaveRequest(householdId, memberReq);
      await service.decideLeaveRequest(householdId, requestId, HouseholdLeaveRequestStatusEnum.REJECTED, ownerReq);
      expect(memberRecords[1].leftAt).toBeNull();
      expect(users.update).not.toHaveBeenCalled();
      await expect(service.decideLeaveRequest(householdId, requestId, HouseholdLeaveRequestStatusEnum.APPROVED, ownerReq)).rejects.toMatchObject({ statusCode: 409 });
    });

    it("prevents non-owners and owners of other households from deciding", async () => {
      await service.createLeaveRequest(householdId, memberReq);
      await expect(service.decideLeaveRequest(householdId, requestId, HouseholdLeaveRequestStatusEnum.APPROVED, memberReq)).rejects.toMatchObject({ statusCode: 403 });
      await expect(service.decideLeaveRequest("other-household", requestId, HouseholdLeaveRequestStatusEnum.APPROVED, ownerReq)).rejects.toMatchObject({ statusCode: 403 });
      expect(members.update).not.toHaveBeenCalled();
      expect(requests.update).not.toHaveBeenCalled();
    });

    it("preserves a SYSTEM account's role when its membership ends", async () => {
      accounts[1].roleId = "system-role";
      await service.createLeaveRequest(householdId, memberReq);
      await service.decideLeaveRequest(householdId, requestId, HouseholdLeaveRequestStatusEnum.APPROVED, ownerReq);
      expect(accounts[1].roleId).toBe("system-role");
      expect(users.update).not.toHaveBeenCalled();
      expect(memberRecords[1].leftAt).toEqual(expect.any(Date));
    });

    it("does not end membership when the no-household role is not configured", async () => {
      await service.createLeaveRequest(householdId, memberReq);
      roles.find.mockResolvedValueOnce([]);
      await expect(service.decideLeaveRequest(householdId, requestId, HouseholdLeaveRequestStatusEnum.APPROVED, ownerReq)).rejects.toMatchObject({ statusCode: 500 });
      expect(memberRecords[1].leftAt).toBeNull();
      expect(requests.update).not.toHaveBeenCalled();
      expect(users.update).not.toHaveBeenCalled();
    });

    it("transfers ownership immediately so the former owner can request to leave", async () => {
      await service.transferOwnership(householdId, memberId, ownerReq);
      expect(memberRecords[0].role).toBe(HouseholdMemberRoleEnum.MEMBER);
      expect(memberRecords[1].role).toBe(HouseholdMemberRoleEnum.OWNER);
      expect(accounts[0].roleId).toBe("member-role");
      expect(accounts[1].roleId).toBe("owner-role");
      expect(households.update).toHaveBeenCalledWith(householdId, { lastOwnerId: memberUserId, updaterId: ownerId });
      await service.createLeaveRequest(householdId, ownerReq);
      await service.decideLeaveRequest(householdId, requestId, HouseholdLeaveRequestStatusEnum.APPROVED, memberReq);
      expect(accounts[0].roleId).toBe("none-role");
      expect(memberRecords[0].leftAt).toEqual(expect.any(Date));
    });

    it("does not transfer to a member with a pending request, an inactive account, or another household", async () => {
      await service.createLeaveRequest(householdId, memberReq);
      await expect(service.transferOwnership(householdId, memberId, ownerReq)).rejects.toMatchObject({ statusCode: 409 });
      leave = null;
      accounts[1].isActive = false;
      await expect(service.transferOwnership(householdId, memberId, ownerReq)).rejects.toMatchObject({ statusCode: 409 });
      accounts[1].isActive = true;
      memberRecords[1].householdId = "other-household";
      await expect(service.transferOwnership(householdId, memberId, ownerReq)).rejects.toMatchObject({ statusCode: 404 });
      expect(members.update).not.toHaveBeenCalled();
    });

    it("preserves SYSTEM roles during ownership transfer", async () => {
      accounts[0].roleId = "system-role";
      accounts[1].roleId = "system-role";
      await service.transferOwnership(householdId, memberId, ownerReq);
      expect(users.update).not.toHaveBeenCalled();
      expect(memberRecords.map((member) => member.role)).toEqual([HouseholdMemberRoleEnum.MEMBER, HouseholdMemberRoleEnum.OWNER]);
    });

    it("preserves the built-in admin account's role during transfer and departure", async () => {
      accounts[0].username = "admin";
      accounts[0].roleId = null;
      await service.transferOwnership(householdId, memberId, ownerReq);
      expect(accounts[0].roleId).toBeNull();
      await service.createLeaveRequest(householdId, ownerReq);
      await service.decideLeaveRequest(householdId, requestId, HouseholdLeaveRequestStatusEnum.APPROVED, memberReq);
      expect(accounts[0].roleId).toBeNull();
      expect(users.update).not.toHaveBeenCalledWith(ownerId, expect.anything());
    });
  });

  it("creates a household and OWNER using the authenticated user in one transaction", async () => {
    const result = await service.create(
      { name: " Gia đình ", createdById: "other", lastOwnerId: "other", inviteCode: "untrusted" },
      undefined,
      request,
    );
    expect(result.id).toBe(householdId);
    expect(households.create).toHaveBeenCalledWith(expect.objectContaining({
      name: "Gia đình", createdById: userId, lastOwnerId: userId, creatorId: userId,
    }));
    expect(households.create.mock.calls[0][0]).not.toHaveProperty("inviteCode");
    expect(members.create).toHaveBeenCalledWith(expect.objectContaining({
      householdId, userId, role: HouseholdMemberRoleEnum.OWNER,
    }));
    expect(roles.find).toHaveBeenCalledWith(expect.objectContaining({
      where: { code: RoleCodeEnum.OWNER, type: RoleTypeEnum.USER, deletedAt: IsNull() },
    }));
    expect(users.update).toHaveBeenCalledWith(userId, { roleId: "assigned-role" });
    expect(withTransaction).toHaveBeenCalledTimes(1);
    expect(users.findOne).toHaveBeenCalledWith(expect.objectContaining({
      lock: { mode: "pessimistic_write" },
    }));
  });

  it("rejects an unauthenticated user or a user with an active membership", async () => {
    await expect(service.create({ name: "Home" })).rejects.toMatchObject({ statusCode: 401 });
    members.findOne.mockResolvedValue({ id: "membership" });
    await expect(service.create({ name: "Home" }, undefined, request)).rejects.toMatchObject({ statusCode: 409 });
    expect(households.save).not.toHaveBeenCalled();
  });

  it("translates the active-membership unique constraint into a conflict", async () => {
    members.save.mockRejectedValueOnce(new QueryFailedError(
      "INSERT", [], Object.assign(new Error("duplicate"), { code: "23505", constraint: "uq_hm_active_user" }),
    ));
    await expect(service.create({ name: "Home" }, undefined, request)).rejects.toMatchObject({ statusCode: 409 });
  });

  it("does not suppress other membership insertion errors", async () => {
    members.save.mockRejectedValueOnce(new Error("database unavailable"));
    await expect(service.create({ name: "Home" }, undefined, request)).rejects.toThrow("database unavailable");
  });

  it("only lets the owner update a household", async () => {
    users.findOne.mockResolvedValue({ id: userId, roleId: "owner-role" });
    roles.findOne.mockResolvedValue({ code: RoleCodeEnum.OWNER, type: RoleTypeEnum.USER });
    members.findOne.mockResolvedValue({ role: HouseholdMemberRoleEnum.MEMBER });
    await expect(service.update(householdId, { name: "New" }, manager, request)).rejects.toMatchObject({ statusCode: 403 });
    expect(households.update).not.toHaveBeenCalled();
  });

  it("allows the owner to update ordinary fields without changing ownership or status", async () => {
    members.findOne
      .mockResolvedValueOnce({ role: HouseholdMemberRoleEnum.OWNER })
      .mockResolvedValueOnce({ household: { id: householdId, name: "New" } });
    households.findOne.mockResolvedValue({ id: householdId, name: "Home", code: null, note: null });
    const result = await service.update(householdId, { name: "New", createdById: "other" }, manager, request);
    expect(result?.name).toBe("New");
    expect(households.update).toHaveBeenCalledWith(householdId, {
      name: "New", code: null, note: null, updaterId: userId,
    });
  });

  it("only lists the authenticated user's active household", async () => {
    members.findOne.mockResolvedValue({ household: { id: householdId, name: "Home", code: null, status: "ACTIVE" } });
    const result = await service.findAllWithPagination({ keyword: "home" }, manager, request);
    expect(result.data).toHaveLength(1);
    expect(members.findOne).toHaveBeenCalledWith(expect.objectContaining({
      where: expect.objectContaining({ userId }),
    }));
    const options = members.findOne.mock.calls[0][0] as { select: { household: object } };
    expect(options.select.household).not.toHaveProperty("inviteCode");
    expect(options.select.household).not.toHaveProperty("inviteExpiresAt");
    const filtered = await service.findAllWithPagination({ keyword: "other" }, manager, request);
    expect(filtered.data).toEqual([]);
  });

  it("does not update a household when the requester is not a member", async () => {
    expect(await service.update(householdId, { name: "New" }, manager, request)).toBeNull();
    expect(households.update).not.toHaveBeenCalled();
  });

  it("allows SYSTEM to update another active household without membership", async () => {
    households.findOne.mockResolvedValue({ id: householdId, name: "Home", code: null, note: null });
    const result = await service.update(householdId, { name: "New" }, manager, systemRequest);
    expect(result?.name).toBe("New");
    expect(members.findOne).not.toHaveBeenCalled();
    expect(households.update).toHaveBeenCalledWith(householdId, expect.objectContaining({ name: "New" }));
  });

  it("lists households across memberships for SYSTEM", async () => {
    const query = {
      select: jest.fn().mockReturnThis(),
      andWhere: jest.fn().mockReturnThis(),
      orderBy: jest.fn().mockReturnThis(),
      skip: jest.fn().mockReturnThis(),
      take: jest.fn().mockReturnThis(),
      getManyAndCount: jest.fn<() => Promise<[object[], number]>>().mockResolvedValue([
        [{ id: householdId, name: "Home" }], 1,
      ]),
    };
    const adminManager = {
      getRepository: () => ({ createQueryBuilder: () => query }),
    } as unknown as EntityManager;
    const result = await service.findAllWithPagination({ page: 1, size: 20 }, adminManager, systemRequest);
    expect(result.data).toHaveLength(1);
    expect(result.pagination?.totalRecords).toBe(1);
    expect(members.findOne).not.toHaveBeenCalled();
  });

  it("returns the authenticated member's role with their household", async () => {
    members.findOne.mockResolvedValue({
      role: HouseholdMemberRoleEnum.OWNER,
      household: { id: householdId, name: "Home", status: "ACTIVE" },
    });
    const result = await service.findAllWithPagination({}, manager, request);
    expect(result.data?.[0]).toMatchObject({ currentMemberRole: HouseholdMemberRoleEnum.OWNER });
  });

  it.each([HouseholdMemberRoleEnum.OWNER, HouseholdMemberRoleEnum.MEMBER])(
    "lets an active %s see only basic details of active household members",
    async (role) => {
      members.findOne.mockResolvedValue({ id: "membership", role });
      const query = {
        innerJoin: jest.fn().mockReturnThis(),
        select: jest.fn().mockReturnThis(),
        where: jest.fn().mockReturnThis(),
        andWhere: jest.fn().mockReturnThis(),
        orderBy: jest.fn().mockReturnThis(),
        addOrderBy: jest.fn().mockReturnThis(),
        getMany: jest.fn<() => Promise<unknown[]>>().mockResolvedValue([{
          id: "member-id", userId, role, joinedAt: new Date("2026-01-01"),
          user: { id: userId, name: "Test", password: "not returned", email: "not returned" },
        }]),
      };
      members.createQueryBuilder.mockReturnValue(query);

      const result = await service.findMembers(householdId, request, manager);
      expect(result).toEqual([{
        id: "member-id", name: "Test", role, joinedAt: new Date("2026-01-01"),
      }]);
      expect(members.findOne).toHaveBeenCalledWith(expect.objectContaining({
        where: {
          householdId, userId, leftAt: IsNull(), deletedAt: IsNull(),
          household: { id: householdId, deletedAt: IsNull() },
        },
      }));
      expect(query.select).toHaveBeenCalledWith([
        "member.id", "member.role", "member.joinedAt", "user.id", "user.name",
      ]);
      expect(query.where).toHaveBeenCalledWith("member.householdId = :householdId", { householdId });
      expect(query.andWhere).toHaveBeenCalledWith("member.leftAt IS NULL");
      expect(query.andWhere).toHaveBeenCalledWith("member.deletedAt IS NULL");
    },
  );

  it("denies non-members and unauthenticated requests before listing members", async () => {
    await expect(service.findMembers(householdId, request, manager)).rejects.toMatchObject({ statusCode: 403 });
    await expect(service.findMembers(householdId, {} as Request, manager)).rejects.toMatchObject({ statusCode: 401 });
    expect(members.createQueryBuilder).not.toHaveBeenCalled();
  });

  it("allows SYSTEM to list members of an existing household but rejects a missing household", async () => {
    households.findOne.mockResolvedValueOnce(null).mockResolvedValueOnce({ id: householdId });
    await expect(service.findMembers(householdId, systemRequest, manager)).rejects.toMatchObject({ statusCode: 404 });
    const query = {
      innerJoin: jest.fn().mockReturnThis(), select: jest.fn().mockReturnThis(),
      where: jest.fn().mockReturnThis(), andWhere: jest.fn().mockReturnThis(),
      orderBy: jest.fn().mockReturnThis(), addOrderBy: jest.fn().mockReturnThis(),
      getMany: jest.fn<() => Promise<unknown[]>>().mockResolvedValue([]),
    };
    members.createQueryBuilder.mockReturnValue(query);
    await expect(service.findMembers(householdId, systemRequest, manager)).resolves.toEqual([]);
    expect(members.findOne).not.toHaveBeenCalled();
  });

  it("does not accept invitation, ownership or archival fields in ordinary create/update bodies", () => {
    const body = { name: "Home", createdById: userId, inviteCode: "code", status: "ARCHIVED", isActive: false };
    expect(CreateHouseholdSchema.parse(body)).toEqual({ name: "Home" });
    expect(UpdateHouseholdSchema.parse(body)).toEqual({ name: "Home" });
  });

  it("creates a 24-hour invite only for an owner of an active household", async () => {
    members.findOne.mockResolvedValue({ role: HouseholdMemberRoleEnum.OWNER });
    households.findOne.mockResolvedValue({ id: householdId });
    const before = Date.now();
    const result = await service.createInviteCode(householdId, request);
    expect(result.inviteCode).toMatch(/^[a-f0-9]{32}$/);
    expect(result.inviteExpiresAt.getTime()).toBeGreaterThanOrEqual(before + 24 * 60 * 60 * 1000);
    expect(result.inviteExpiresAt.getTime()).toBeLessThanOrEqual(Date.now() + 24 * 60 * 60 * 1000);
    expect(households.update).toHaveBeenCalledWith(householdId, {
      ...result, updaterId: userId,
    });
    expect(households.findOne).toHaveBeenCalledWith(expect.objectContaining({
      where: expect.objectContaining({ status: "ACTIVE", isActive: true }),
      lock: { mode: "pessimistic_write" },
    }));
  });

  it("denies invite management to non-owners and inactive households", async () => {
    users.findOne.mockResolvedValue({ id: userId, roleId: "owner-role" });
    roles.findOne.mockResolvedValue({ code: RoleCodeEnum.OWNER, type: RoleTypeEnum.USER });
    members.findOne.mockResolvedValue({ role: HouseholdMemberRoleEnum.MEMBER });
    await expect(service.createInviteCode(householdId, request)).rejects.toMatchObject({ statusCode: 403 });
    await expect(service.revokeInviteCode(householdId, request)).rejects.toMatchObject({ statusCode: 403 });
    members.findOne.mockResolvedValue({ role: HouseholdMemberRoleEnum.OWNER });
    households.findOne.mockResolvedValue(null);
    await expect(service.createInviteCode(householdId, request)).rejects.toMatchObject({ statusCode: 400 });
    expect(households.update).not.toHaveBeenCalled();
  });

  it("returns the current invite to the owner only while it is valid", async () => {
    members.findOne.mockResolvedValue({ role: HouseholdMemberRoleEnum.OWNER });
    const invite = { inviteCode: "a".repeat(32), inviteExpiresAt: new Date(Date.now() + 60_000) };
    households.findOne.mockResolvedValue({ id: householdId, ...invite });
    await expect(service.getInviteCode(householdId, request)).resolves.toEqual(invite);
    households.findOne.mockResolvedValue({ id: householdId, ...invite, inviteExpiresAt: new Date(Date.now() - 1) });
    await expect(service.getInviteCode(householdId, request)).resolves.toBeNull();
    users.findOne.mockResolvedValue({ id: userId, roleId: "owner-role" });
    roles.findOne.mockResolvedValue({ code: RoleCodeEnum.OWNER, type: RoleTypeEnum.USER });
    members.findOne.mockResolvedValue({ role: HouseholdMemberRoleEnum.MEMBER });
    await expect(service.getInviteCode(householdId, request)).rejects.toMatchObject({ statusCode: 403 });
    expect(households.update).not.toHaveBeenCalled();
  });

  it("revokes the existing code", async () => {
    members.findOne.mockResolvedValue({ role: HouseholdMemberRoleEnum.OWNER });
    households.findOne.mockResolvedValue({ id: householdId });
    await service.revokeInviteCode(householdId, request);
    expect(households.update).toHaveBeenCalledWith(householdId, {
      inviteCode: null, inviteExpiresAt: null, updaterId: userId,
    });
  });

  it("joins as MEMBER without returning the invite code", async () => {
    users.findOne.mockResolvedValue({ id: userId, isActive: true, canLogin: true });
    households.findOne.mockResolvedValue({
      id: householdId, name: "Home", inviteExpiresAt: new Date(Date.now() + 60_000),
    });
    const inviteCode = "a".repeat(32);
    const result = await service.joinByInvite(inviteCode, request);
    expect(result).toEqual({ id: householdId, name: "Home", currentMemberRole: HouseholdMemberRoleEnum.MEMBER });
    expect(members.create).toHaveBeenCalledWith({
      householdId, userId, role: HouseholdMemberRoleEnum.MEMBER, creatorId: userId,
    });
    expect(roles.find).toHaveBeenCalledWith(expect.objectContaining({
      where: { code: RoleCodeEnum.MEMBER, type: RoleTypeEnum.USER, deletedAt: IsNull() },
    }));
    expect(users.update).toHaveBeenCalledWith(userId, { roleId: "assigned-role" });
    expect(households.findOne).toHaveBeenCalledWith(expect.objectContaining({
      where: expect.objectContaining({ inviteCode, isActive: true, status: "ACTIVE" }),
      lock: { mode: "pessimistic_write" },
    }));
  });

  it("does not create membership when the required household role is missing", async () => {
    roles.find.mockResolvedValue([]);
    await expect(service.create({ name: "Home" }, undefined, request)).rejects.toMatchObject({ statusCode: 500 });
    expect(households.save).not.toHaveBeenCalled();
    expect(members.save).not.toHaveBeenCalled();
    expect(users.update).not.toHaveBeenCalled();
  });

  it("does not replace a system administrator role when creating a household", async () => {
    await service.create({ name: "Home" }, undefined, systemRequest);
    expect(roles.find).not.toHaveBeenCalled();
    expect(users.update).not.toHaveBeenCalled();
    expect(members.create).toHaveBeenCalledWith(expect.objectContaining({
      role: HouseholdMemberRoleEnum.OWNER,
    }));
  });

  it("does not join when the member role is missing", async () => {
    roles.find.mockResolvedValue([]);
    households.findOne.mockResolvedValue({
      id: householdId, name: "Home", inviteExpiresAt: new Date(Date.now() + 60_000),
    });
    await expect(service.joinByInvite("a".repeat(32), request)).rejects.toMatchObject({ statusCode: 500 });
    expect(members.save).not.toHaveBeenCalled();
    expect(users.update).not.toHaveBeenCalled();
  });

  it("rejects expired, revoked or invalid invites and existing members", async () => {
    users.findOne.mockResolvedValue({ id: userId, isActive: true, canLogin: true });
    households.findOne.mockResolvedValueOnce(null).mockResolvedValueOnce({
      id: householdId, inviteExpiresAt: new Date(Date.now() - 1),
    });
    await expect(service.joinByInvite("a".repeat(32), request)).rejects.toMatchObject({ statusCode: 400 });
    await expect(service.joinByInvite("a".repeat(32), request)).rejects.toMatchObject({ statusCode: 400 });
    members.findOne.mockResolvedValue({ id: "membership" });
    await expect(service.joinByInvite("a".repeat(32), request)).rejects.toMatchObject({ statusCode: 409 });
    expect(members.save).not.toHaveBeenCalled();
  });

  it("translates concurrent membership conflicts and propagates other failures", async () => {
    users.findOne.mockResolvedValue({ id: userId, isActive: true, canLogin: true });
    households.findOne.mockResolvedValue({
      id: householdId, name: "Home", inviteExpiresAt: new Date(Date.now() + 60_000),
    });
    members.save.mockRejectedValueOnce(new QueryFailedError(
      "INSERT", [], Object.assign(new Error("duplicate"), { code: "23505", constraint: "uq_hm_active_user" }),
    )).mockRejectedValueOnce(new Error("database unavailable"));
    await expect(service.joinByInvite("a".repeat(32), request)).rejects.toMatchObject({ statusCode: 409 });
    await expect(service.joinByInvite("a".repeat(32), request)).rejects.toThrow("database unavailable");
  });

  it("does not expose invite codes in database error responses", async () => {
    users.findOne.mockResolvedValue({ id: userId, isActive: true, canLogin: true });
    const secret = "a".repeat(32);
    households.findOne.mockRejectedValueOnce(new QueryFailedError(
      "SELECT invite", [secret], Object.assign(new Error("database error"), { code: "XX000" }),
    ));
    await expect(service.joinByInvite(secret, request)).rejects.toMatchObject({
      statusCode: 500, message: "Không thể xử lý lời mời",
    });
  });

  it("validates invite code shape and normalizes case", () => {
    expect(JoinHouseholdByInviteSchema.parse({ inviteCode: ` ${"A".repeat(32)} ` }).inviteCode).toBe("a".repeat(32));
    expect(JoinHouseholdByInviteSchema.safeParse({ inviteCode: "invalid" }).success).toBe(false);
  });
});
