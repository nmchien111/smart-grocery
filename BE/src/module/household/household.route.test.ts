import "reflect-metadata";
import { describe, expect, it, jest } from "@jest/globals";
import express, { ErrorRequestHandler } from "express";
import { AddressInfo } from "net";
import { HouseholdLeaveRequestStatusEnum, HouseholdMemberRoleEnum } from "@/shared/constants/enum";
import { HouseholdLeaveRequest } from "@/database/models/HouseholdLeaveRequest";
import { AppError, ForbiddenError } from "@/shared/types/errors";
import { HouseholdController } from "./household.controller";
import { HouseholdRepository } from "./household.repository";
import { HouseholdRouter } from "./household.route";
import { HouseholdService } from "./household.service";

jest.mock("@/shared/utils/repositoryFactory", () => ({ RepositoryFactory: {} }));

describe("household leave request routes", () => {
  it("validates and routes leave requests and ownership transfers", async () => {
    const householdId = "00000000-0000-4000-8000-000000000002";
    const memberId = "00000000-0000-4000-8000-000000000003";
    const requestId = "00000000-0000-4000-8000-000000000004";
    const userId = "00000000-0000-4000-8000-000000000005";
    const leave = Object.assign(new HouseholdLeaveRequest(), {
      id: requestId,
      memberId,
      status: HouseholdLeaveRequestStatusEnum.PENDING,
      decidedById: null,
      decidedAt: null,
      createdAt: new Date("2026-01-01"),
      note: "internal field",
      creatorId: userId,
    });
    const service = new HouseholdService(new HouseholdRepository());
    const create = jest.spyOn(service, "createLeaveRequest").mockResolvedValue(leave);
    const mine = jest.spyOn(service, "findMyLeaveRequest").mockResolvedValue(leave);
    const pending = jest.spyOn(service, "findPendingLeaveRequests").mockResolvedValue([{
      id: requestId, memberId, userId, name: "Member", createdAt: new Date("2026-01-01"),
    }]);
    const decide = jest.spyOn(service, "decideLeaveRequest").mockResolvedValue(leave);
    const transfer = jest.spyOn(service, "transferOwnership").mockResolvedValue();
    const app = express();
    app.use(express.json());
    app.use((req, _res, next) => {
      req.user = { userId, username: "test" };
      next();
    });
    app.use("/household", new HouseholdRouter(new HouseholdController(service)).getRouter());
    const handleError: ErrorRequestHandler = (error: unknown, _req, res, _next) => {
      res.status(error instanceof AppError ? error.statusCode : 500).json({ success: false });
    };
    app.use(handleError);
    const server = app.listen(0, "127.0.0.1");

    try {
      await new Promise<void>((resolve) => server.once("listening", resolve));
      const { port } = server.address() as AddressInfo;
      const base = `http://127.0.0.1:${port}/household/${householdId}`;
      const sendJson = (url: string, method: string, body: object) => fetch(url, {
        method, headers: { "Content-Type": "application/json" }, body: JSON.stringify(body),
      });

      const created = await sendJson(`${base}/leave-requests`, "POST", { memberId: "ignored" });
      expect(created.status).toBe(201);
      expect((await created.json() as { data: unknown }).data).toEqual({
        id: requestId, memberId, status: "PENDING", decidedById: null,
        decidedAt: null, createdAt: "2026-01-01T00:00:00.000Z",
      });
      expect(create).toHaveBeenCalledWith(householdId, expect.objectContaining({ user: expect.objectContaining({ userId }) }));

      const own = await fetch(`${base}/leave-requests/me`);
      expect(own.status).toBe(200);
      expect((await own.json() as { data: { id: string } }).data.id).toBe(requestId);
      expect(mine).toHaveBeenCalledWith(householdId, expect.objectContaining({ user: expect.objectContaining({ userId }) }));

      const list = await fetch(`${base}/leave-requests`);
      expect(list.status).toBe(200);
      expect((await list.json() as { data: unknown }).data).toEqual([{
        id: requestId, memberId, userId, name: "Member", createdAt: "2026-01-01T00:00:00.000Z",
      }]);
      expect(pending).toHaveBeenCalledWith(householdId, expect.objectContaining({ user: expect.objectContaining({ userId }) }));

      for (const decision of [HouseholdLeaveRequestStatusEnum.APPROVED, HouseholdLeaveRequestStatusEnum.REJECTED] as const) {
        const response = await sendJson(`${base}/leave-requests/${requestId}`, "PATCH", { decision });
        expect(response.status).toBe(200);
        expect(decide).toHaveBeenLastCalledWith(householdId, requestId, decision, expect.objectContaining({ user: expect.objectContaining({ userId }) }));
      }
      const transferred = await sendJson(`${base}/transfer-ownership`, "POST", { memberId });
      expect(transferred.status).toBe(200);
      expect(transfer).toHaveBeenCalledWith(householdId, memberId, expect.objectContaining({ user: expect.objectContaining({ userId }) }));

      expect((await fetch(`http://127.0.0.1:${port}/household/invalid/leave-requests/me`)).status).toBe(400);
      expect((await sendJson(`${base}/leave-requests/invalid`, "PATCH", { decision: "APPROVED" })).status).toBe(400);
      expect((await sendJson(`${base}/leave-requests/${requestId}`, "PATCH", { decision: "PENDING" })).status).toBe(400);
      expect((await sendJson(`${base}/leave-requests/${requestId}`, "PATCH", {})).status).toBe(400);
      expect((await sendJson(`${base}/transfer-ownership`, "POST", { memberId: "invalid" })).status).toBe(400);
      expect(decide).toHaveBeenCalledTimes(2);
      expect(transfer).toHaveBeenCalledTimes(1);

      decide.mockRejectedValueOnce(new ForbiddenError("Only owner"));
      expect((await sendJson(`${base}/leave-requests/${requestId}`, "PATCH", { decision: "APPROVED" })).status).toBe(403);
    } finally {
      await new Promise<void>((resolve, reject) =>
        server.close((error) => error ? reject(error) : resolve()),
      );
      create.mockRestore();
      mine.mockRestore();
      pending.mockRestore();
      decide.mockRestore();
      transfer.mockRestore();
    }
  });
});

describe("household invitation route", () => {
  it("routes join correctly and limits attempts per authenticated user", async () => {
    const service = new HouseholdService(new HouseholdRepository());
    const join = jest.spyOn(service, "joinByInvite").mockResolvedValue({
      id: "household-id", name: "Home", currentMemberRole: HouseholdMemberRoleEnum.MEMBER,
    });
    const current = jest.spyOn(service, "findCurrent").mockResolvedValue(null);
    const members = jest.spyOn(service, "findMembers").mockResolvedValue([{
      id: "member-id", name: "Test", role: HouseholdMemberRoleEnum.MEMBER,
      joinedAt: new Date("2026-01-01"),
    }]);
    const router = new HouseholdRouter(new HouseholdController(service));
    const app = express();
    app.use(express.json());
    app.use((req, _res, next) => {
      req.user = { userId: req.get("X-Test-User") || "test-invite-user", username: "test" };
      next();
    });
    app.use("/household", router.getRouter());
    const server = app.listen(0, "127.0.0.1");

    try {
      await new Promise<void>((resolve) => server.once("listening", resolve));
      const address = server.address() as AddressInfo;
      const currentResponse = await fetch(`http://127.0.0.1:${address.port}/household/current`);
      expect(currentResponse.status).toBe(200);
      expect((await currentResponse.json() as { data: unknown }).data).toBeNull();
      expect(current).toHaveBeenCalledTimes(1);
      const householdId = "00000000-0000-4000-8000-000000000002";
      const membersResponse = await fetch(`http://127.0.0.1:${address.port}/household/${householdId}/members`);
      expect(membersResponse.status).toBe(200);
      expect((await membersResponse.json() as { data: unknown }).data).toEqual([{
        id: "member-id", name: "Test", role: HouseholdMemberRoleEnum.MEMBER,
        joinedAt: "2026-01-01T00:00:00.000Z",
      }]);
      expect(members).toHaveBeenCalledWith(householdId, expect.objectContaining({
        user: expect.objectContaining({ userId: "test-invite-user" }),
      }));
      const url = `http://127.0.0.1:${address.port}/household/join`;
      for (let attempt = 0; attempt < 11; attempt++) {
        const response = await fetch(url, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ inviteCode: "a".repeat(32) }),
        });
        expect(response.status).toBe(attempt < 10 ? 201 : 429);
      }
      expect(join).toHaveBeenCalledTimes(10);
      const otherUserResponse = await fetch(url, {
        method: "POST",
        headers: { "Content-Type": "application/json", "X-Test-User": "other-user" },
        body: JSON.stringify({ inviteCode: "a".repeat(32) }),
      });
      expect(otherUserResponse.status).toBe(201);
      expect(join).toHaveBeenCalledTimes(11);
    } finally {
      await new Promise<void>((resolve, reject) =>
        server.close((error) => error ? reject(error) : resolve()),
      );
      join.mockRestore();
      current.mockRestore();
      members.mockRestore();
    }
  });
});
