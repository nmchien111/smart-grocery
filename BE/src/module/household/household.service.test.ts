import "reflect-metadata";
import { describe, expect, it, jest, beforeEach } from "@jest/globals";
import { Request } from "express";
import { EntityManager, QueryFailedError } from "typeorm";
import { Household } from "@/database/models/Household";
import { HouseholdMember } from "@/database/models/HouseholdMember";
import { User } from "@/database/models/User";
import { RoleTypeEnum } from "@/database/models/Role";
import { HouseholdMemberRoleEnum } from "@/shared/constants/enum";
import { withTransaction } from "@/shared/base/TransactionManager";
import { HouseholdRepository } from "./household.repository";
import { HouseholdService } from "./household.service";
import { CreateHouseholdSchema, UpdateHouseholdSchema } from "./household.validator";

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
  const users = { findOne: jest.fn<(options: unknown) => Promise<unknown>>() };
  const members = {
    findOne: jest.fn<(options: unknown) => Promise<unknown>>(),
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
      if (entity === HouseholdMember) return members;
      if (entity === Household) return households;
      throw new Error("Unexpected repository");
    },
  } as unknown as EntityManager;

  beforeEach(() => {
    jest.clearAllMocks();
    users.findOne.mockResolvedValue({ id: userId });
    members.findOne.mockResolvedValue(null);
    jest.mocked(withTransaction).mockImplementation(async (callback) => callback(manager));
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

  it("does not accept invitation, ownership or archival fields in ordinary create/update bodies", () => {
    const body = { name: "Home", createdById: userId, inviteCode: "code", status: "ARCHIVED", isActive: false };
    expect(CreateHouseholdSchema.parse(body)).toEqual({ name: "Home" });
    expect(UpdateHouseholdSchema.parse(body)).toEqual({ name: "Home" });
  });
});
