import "reflect-metadata";
import { afterAll, beforeAll, describe, expect, it, jest } from "@jest/globals";
import express, { ErrorRequestHandler } from "express";
import { Server } from "http";
import { AddressInfo } from "net";
import { ReportController } from "./report.controller";
import { ReportRouter } from "./report.route";
import { ReportService } from "./report.service";
import { ReportInventory, ReportOverview, ReportSpending } from "./report.interface";

jest.mock("@/config/database", () => ({ __esModule: true, default: {} }));
jest.mock("@/shared/utils/repositoryFactory", () => ({ RepositoryFactory: {} }));

describe("report route", () => {
  const service = {
    getOverview: jest.fn<(userId: string, query: object) => Promise<ReportOverview>>()
      .mockResolvedValue({} as ReportOverview),
    getInventory: jest.fn<(userId: string, query: object) => Promise<ReportInventory>>()
      .mockResolvedValue({} as ReportInventory),
    getSpending: jest.fn<(userId: string, query: object) => Promise<ReportSpending>>()
      .mockResolvedValue({} as ReportSpending),
  };
  let server: Server;
  let url: string;

  beforeAll(async () => {
    const app = express();
    app.use((req, _res, next) => {
      if (req.header("x-user")) req.user = { userId: req.header("x-user")! } as typeof req.user;
      req.permissions = { report: req.header("x-report-read") ? ["read"] : [] };
      next();
    });
    app.use(new ReportRouter(new ReportController(service as unknown as ReportService)).getRouter());
    const handleError: ErrorRequestHandler = (error, _req, res, _next) => {
      res.status(error.statusCode || 500).json({ message: error.message });
    };
    app.use(handleError);
    server = app.listen(0, "127.0.0.1");
    await new Promise<void>((resolve) => server.once("listening", resolve));
    url = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
  });

  afterAll(async () => {
    if (server) await new Promise<void>((resolve, reject) => server.close((error) => error ? reject(error) : resolve()));
  });

  it("requires authentication and report.read", async () => {
    for (const endpoint of ["overview", "inventory", "spending"]) {
      expect((await fetch(`${url}/${endpoint}`)).status).toBe(401);
      expect((await fetch(`${url}/${endpoint}`, { headers: { "x-user": "user-a" } })).status).toBe(401);
    }
    expect(service.getOverview).not.toHaveBeenCalled();
    expect(service.getInventory).not.toHaveBeenCalled();
    expect(service.getSpending).not.toHaveBeenCalled();
  });

  it("validates the period and does not trust a client household ID", async () => {
    const headers = { "x-user": "user-a", "x-report-read": "1" };
    for (const endpoint of ["overview", "inventory", "spending"]) {
      expect((await fetch(`${url}/${endpoint}?fromDate=2026-01-03`, { headers })).status).toBe(400);
      expect((await fetch(`${url}/${endpoint}?fromDate=2026-01-04&toDate=2026-01-03`, { headers })).status).toBe(400);
      const response = await fetch(`${url}/${endpoint}?fromDate=2026-01-01&toDate=2026-01-03&householdId=forged`, { headers });
      expect(response.status).toBe(200);
      expect(response.headers.get("cache-control")).toBe("no-store");
    }
    expect(service.getOverview).toHaveBeenCalledWith("user-a", { fromDate: "2026-01-01", toDate: "2026-01-03" });
    expect(service.getSpending).toHaveBeenCalledWith("user-a", { fromDate: "2026-01-01", toDate: "2026-01-03" });
    expect(service.getInventory).toHaveBeenCalledWith("user-a", { fromDate: "2026-01-01", toDate: "2026-01-03" });
  });
});
