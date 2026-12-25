import { injectable, inject } from "inversify";
import { HouseholdService } from "./household.service";
import { BaseController } from "@/shared/base/BaseController";
import { HOUSEHOLD_TYPES } from "./household.types";
import { Household } from "@/database/models/Household";
import { Request, Response } from "express";
import { asyncHandler, sendResponse } from "@/shared/utils/controller.utils";

@injectable()
export class HouseholdController extends BaseController<Household> {
  protected service: HouseholdService;
  constructor(
    @inject(HOUSEHOLD_TYPES.HouseholdService) service: HouseholdService,
  ) {
    super();
    this.service = service;
  }

  getCurrent = asyncHandler(async (req: Request, res: Response) => {
    const data = await this.service.findCurrent(req);
    sendResponse({ res, data });
  });

  getMembers = asyncHandler(async (req: Request, res: Response) => {
    const data = await this.service.findMembers(req.params.id, req);
    sendResponse({ res, data });
  });

  createInviteCode = asyncHandler(async (req: Request, res: Response) => {
    const data = await this.service.createInviteCode(req.params.id, req);
    res.set("Cache-Control", "no-store");
    sendResponse({ res, data, message: "Tạo mã mời thành công" });
  });

  revokeInviteCode = asyncHandler(async (req: Request, res: Response) => {
    await this.service.revokeInviteCode(req.params.id, req);
    sendResponse({ res, message: "Thu hồi mã mời thành công" });
  });

  joinByInvite = asyncHandler(async (req: Request, res: Response) => {
    const data = await this.service.joinByInvite(req.body.inviteCode, req);
    sendResponse({
      res,
      data,
      statusCode: 201,
      message: "Tham gia hộ gia đình thành công",
    });
  });
}
