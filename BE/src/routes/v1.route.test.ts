import "reflect-metadata";
import { describe, expect, it, jest } from "@jest/globals";
import express, { NextFunction, Request, Response } from "express";
import { AddressInfo } from "net";
import router from "./v1.route";
import { AppError } from "@/shared/types/errors";

jest.mock("@/config/container", () => ({
  container: {
    get: () => ({
      getRouter: () => (_req: Request, res: Response) => res.status(200).end(),
    }),
  },
}));

jest.mock("@/shared/middleware/auth.middleware", () => ({
  authenticate: (_req: Request, _res: Response, next: NextFunction) => next(),
  authorization: (_req: Request, _res: Response, next: NextFunction) => next(),
}));

describe("v1 unavailable routes", () => {
  it("keeps the legacy AI route blocked and exposes the report router", async () => {
    const app = express();
    app.use("/v1", router);
    app.use((err: AppError, _req: Request, res: Response, _next: NextFunction) => {
      res.status(err.statusCode || 500).json({ message: err.message });
    });
    const server = app.listen(0, "127.0.0.1");

    try {
      await new Promise<void>((resolve) => server.once("listening", resolve));
      const { port } = server.address() as AddressInfo;
      const base = `http://127.0.0.1:${port}/v1`;
      const response = await fetch(`${base}/ai/example`, { method: "POST" });
      expect(response.status).toBe(503);
      expect(await response.json()).toMatchObject({ message: "Chức năng đang được hoàn thiện" });
      expect((await fetch(`${base}/report/summary`)).status).toBe(200);
      expect((await fetch(`${base}/household/current`)).status).toBe(200);
    } finally {
      await new Promise<void>((resolve, reject) =>
        server.close((error) => error ? reject(error) : resolve()),
      );
    }
  });

  it("passes inventory history to its dedicated router", async () => {
    const app = express();
    app.use("/v1", router);
    const server = app.listen(0, "127.0.0.1");
    try {
      await new Promise<void>((resolve) => server.once("listening", resolve));
      const { port } = server.address() as AddressInfo;
      expect((await fetch(`http://127.0.0.1:${port}/v1/inventory-transaction`)).status).toBe(200);
    } finally {
      await new Promise<void>((resolve, reject) =>
        server.close((error) => error ? reject(error) : resolve()),
      );
    }
  });
});
