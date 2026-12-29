import { injectable, inject } from "inversify";
import { HouseholdService } from "./household.service";
import { BaseController } from "@/shared/base/BaseController";
import { HOUSEHOLD_TYPES } from "./household.types";
import { Household } from "@/database/models/Household";
import { HouseholdLeaveRequest } from "@/database/models/HouseholdLeaveRequest";
import { Request, Response } from "express";
import { asyncHandler, sendResponse } from "@/shared/utils/controller.utils";
import {
  DecideHouseholdLeaveRequestDto,
  TransferHouseholdOwnershipDto,
} from "./household.validator";

function leaveRequestResponse(request: HouseholdLeaveRequest | null) {
  if (!request) return null;
  return {
    id: request.id,
    memberId: request.memberId,
    status: request.status,
    decidedById: request.decidedById,
    decidedAt: request.decidedAt,
    createdAt: request.createdAt,
  };
}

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

  getInviteCode = asyncHandler(async (req: Request, res: Response) => {
    const data = await this.service.getInviteCode(req.params.id, req);
    res.set("Cache-Control", "no-store");
    sendResponse({ res, data });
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

  createLeaveRequest = asyncHandler(async (req: Request, res: Response) => {
    const data = await this.service.createLeaveRequest(req.params.id, req);
    sendResponse({
      res,
      data: leaveRequestResponse(data),
      statusCode: 201,
      message: "Đã gửi yêu cầu rời gia đình",
    });
  });

  getMyLeaveRequest = asyncHandler(async (req: Request, res: Response) => {
    const data = await this.service.findMyLeaveRequest(req.params.id, req);
    sendResponse({ res, data: leaveRequestResponse(data) });
  });

  getPendingLeaveRequests = asyncHandler(async (req: Request, res: Response) => {
    const data = await this.service.findPendingLeaveRequests(req.params.id, req);
    sendResponse({ res, data });
  });

  decideLeaveRequest = asyncHandler(async (req: Request, res: Response) => {
    const { decision }: DecideHouseholdLeaveRequestDto = req.body;
    const data = await this.service.decideLeaveRequest(
      req.params.id,
      req.params.requestId,
      decision,
      req,
    );
    sendResponse({ res, data: leaveRequestResponse(data), message: "Đã xử lý yêu cầu rời gia đình" });
  });

  transferOwnership = asyncHandler(async (req: Request, res: Response) => {
    const { memberId }: TransferHouseholdOwnershipDto = req.body;
    await this.service.transferOwnership(req.params.id, memberId, req);
    sendResponse({ res, message: "Đã chuyển quyền chủ hộ" });
  });
}
