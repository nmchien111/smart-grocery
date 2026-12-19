import "reflect-metadata";
import { describe, expect, it, jest } from "@jest/globals";
import { Request, Response, response as expressResponse } from "express";
import { User } from "@/database/models/User";
import { UserController } from "./user.controller";
import { UserRepository } from "./user.repository";
import { UserService } from "./user.service";

jest.mock("@/shared/utils/repositoryFactory", () => ({ RepositoryFactory: {} }));

describe("UserController.create", () => {
  const service = new UserService(new UserRepository());
  const controller = new UserController(service);

  it("returns public user fields without exposing a saved password", async () => {
    const user = Object.assign(new User(), {
      id: "user-id",
      name: "User",
      username: "user",
      password: "saved-password-hash",
      internalSecret: "private",
      avatar: [],
      note: "Note",
    });
    const create = jest.spyOn(service, "create").mockResolvedValueOnce(user);
    const request = { body: { name: "User" } } as Request;
    const status = jest.fn<Response["status"]>().mockReturnThis();
    const json = jest.fn<Response["json"]>();
    const response: Response = Object.create(expressResponse);
    response.status = status;
    response.json = json;
    const next = jest.fn<(error?: unknown) => void>();

    await controller.create(request, response, next);

    expect(create).toHaveBeenCalledWith(request.body, undefined, request);
    expect(status).toHaveBeenCalledWith(201);
    expect(json).toHaveBeenCalledWith(expect.objectContaining({
      success: true,
      statusCode: 201,
      message: "Created successfully",
      data: expect.objectContaining({ id: "user-id", name: "User", avatar: [], note: "Note" }),
    }));
    const payload = json.mock.calls[0][0] as { data: Record<string, unknown> };
    expect(payload.data).not.toHaveProperty("password");
    expect(payload.data).not.toHaveProperty("internalSecret");
    expect(next).not.toHaveBeenCalled();
  });

  it("passes creation errors to the existing error handler", async () => {
    const error = new Error("Creation failed");
    jest.spyOn(service, "create").mockRejectedValueOnce(error);
    const response: Response = Object.create(expressResponse);
    response.status = jest.fn<Response["status"]>();
    response.json = jest.fn<Response["json"]>();
    const next = jest.fn<(error?: unknown) => void>();

    await controller.create({ body: {} } as Request, response, next);

    expect(next).toHaveBeenCalledWith(error);
    expect(response.status).not.toHaveBeenCalled();
  });
});
