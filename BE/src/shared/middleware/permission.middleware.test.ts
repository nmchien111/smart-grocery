import { describe, expect, it } from "@jest/globals";
import { NextFunction, Request, Response } from "express";
import { RoleTypeEnum } from "@/database/models/Role";
import { isSystemAdmin, requireSystemAdmin } from "./permission.middleware";

describe("system administrator access", () => {
  it("recognizes the role-free super admin and SYSTEM accounts, but not USER accounts", () => {
    expect(isSystemAdmin({ username: "admin", role: null })).toBe(true);
    expect(isSystemAdmin({ username: "staff", role: { type: RoleTypeEnum.SYSTEM } })).toBe(true);
    expect(isSystemAdmin({ username: "member", role: { type: RoleTypeEnum.USER } })).toBe(false);
  });

  it("rejects an ordinary user from system-only routes", () => {
    let received: unknown;
    const next: NextFunction = (error?: unknown) => { received = error; };
    requireSystemAdmin(
      { user: { userId: "user", username: "member", role: { type: RoleTypeEnum.USER } } } as unknown as Request,
      {} as Response,
      next,
    );
    expect(received).toMatchObject({ statusCode: 403 });
  });
});
