import "reflect-metadata";
import { describe, expect, it, jest } from "@jest/globals";
import express from "express";
import { AddressInfo } from "net";
import { HouseholdMemberRoleEnum } from "@/shared/constants/enum";
import { HouseholdController } from "./household.controller";
import { HouseholdRepository } from "./household.repository";
import { HouseholdRouter } from "./household.route";
import { HouseholdService } from "./household.service";

jest.mock("@/shared/utils/repositoryFactory", () => ({ RepositoryFactory: {} }));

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
