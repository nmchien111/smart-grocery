import { zodValidate } from "@/shared/middleware/validation.middleware";
import { Router } from "express";
import { inject, injectable } from "inversify";
import {
  CreateHouseholdSchema,
  UpdateHouseholdSchema,
  HouseholdParamsSchema,
  HouseholdQuerySchema,
  JoinHouseholdByInviteSchema,
  HouseholdLeaveRequestParamsSchema,
  DecideHouseholdLeaveRequestSchema,
  TransferHouseholdOwnershipSchema,
} from "./household.validator";
import { HOUSEHOLD_TYPES } from "./household.types";
import { HouseholdController } from "./household.controller";
import { ServiceUnavailableError } from "@/shared/types/errors";
import { rateLimit } from "express-rate-limit";

const inviteAttemptLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  standardHeaders: true,
  legacyHeaders: false,
  keyGenerator: (req) => req.user!.userId,
  message: { success: false, statusCode: 429, message: "Quá nhiều lần thử mã mời, vui lòng thử lại sau" },
});

@injectable()
export class HouseholdRouter {
  private router: Router;

  constructor(
    @inject(HOUSEHOLD_TYPES.HouseholdController)
    private householdController: HouseholdController,
  ) {
    this.router = Router();
    this.initializeRoutes();
  }

  private initializeRoutes(): void {
    this.router.get(
      "/",
      zodValidate(HouseholdQuerySchema, "query"),
      this.householdController.getAllWithPagination,
    );

    this.router.post(
      "/",
      zodValidate(CreateHouseholdSchema, "body"),
      this.householdController.create,
    );

    this.router.post(
      "/join",
      inviteAttemptLimiter,
      zodValidate(JoinHouseholdByInviteSchema, "body"),
      this.householdController.joinByInvite,
    );

    this.router.get("/current", this.householdController.getCurrent);

    this.router.get(
      "/:id/members",
      zodValidate(HouseholdParamsSchema, "params"),
      this.householdController.getMembers,
    );

    this.router.post(
      "/:id/invite-code",
      zodValidate(HouseholdParamsSchema, "params"),
      this.householdController.createInviteCode,
    );

    this.router.get(
      "/:id/invite-code",
      zodValidate(HouseholdParamsSchema, "params"),
      this.householdController.getInviteCode,
    );

    this.router.delete(
      "/:id/invite-code",
      zodValidate(HouseholdParamsSchema, "params"),
      this.householdController.revokeInviteCode,
    );

    this.router.post(
      "/:id/leave-requests",
      zodValidate(HouseholdParamsSchema, "params"),
      this.householdController.createLeaveRequest,
    );

    this.router.get(
      "/:id/leave-requests/me",
      zodValidate(HouseholdParamsSchema, "params"),
      this.householdController.getMyLeaveRequest,
    );

    this.router.get(
      "/:id/leave-requests",
      zodValidate(HouseholdParamsSchema, "params"),
      this.householdController.getPendingLeaveRequests,
    );

    this.router.patch(
      "/:id/leave-requests/:requestId",
      zodValidate(HouseholdLeaveRequestParamsSchema, "params"),
      zodValidate(DecideHouseholdLeaveRequestSchema, "body"),
      this.householdController.decideLeaveRequest,
    );

    this.router.post(
      "/:id/transfer-ownership",
      zodValidate(HouseholdParamsSchema, "params"),
      zodValidate(TransferHouseholdOwnershipSchema, "body"),
      this.householdController.transferOwnership,
    );

    this.router.get(
      "/:id",
      zodValidate(HouseholdParamsSchema, "params"),
      this.householdController.getById,
    );

    this.router.put(
      "/:id",
      zodValidate(HouseholdParamsSchema, "params"),
      zodValidate(UpdateHouseholdSchema, "body"),
      this.householdController.update,
    );

    this.router.delete(
      "/:id",
      zodValidate(HouseholdParamsSchema, "params"),
      (_req, _res, next) => next(new ServiceUnavailableError("Household deletion is not available")),
    );
  }

  public getRouter(): Router {
    return this.router;
  }
}
