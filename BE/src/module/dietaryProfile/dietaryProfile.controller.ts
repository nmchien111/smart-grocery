import { injectable, inject } from "inversify";
import { Request, Response } from "express";
import { DietaryProfileService } from "./dietaryProfile.service";
import { BaseController } from "@/shared/base/BaseController";
import { DIETARY_PROFILE_TYPES } from "./dietaryProfile.types";
import { UserDietaryProfile } from "@/database/models/UserDietaryProfile";
import { asyncHandler, sendResponse } from "@/shared/utils/controller.utils";

@injectable()
export class DietaryProfileController extends BaseController<UserDietaryProfile> {
  protected service: DietaryProfileService;
  constructor(
    @inject(DIETARY_PROFILE_TYPES.DietaryProfileService)
    service: DietaryProfileService,
  ) {
    super();
    this.service = service;
  }

  getMine = asyncHandler(async (req: Request, res: Response) => {
    sendResponse({ res, data: await this.service.findMine(req) });
  });

  getForMember = asyncHandler(async (req: Request, res: Response) => {
    sendResponse({ res, data: await this.service.findForMember(req, req.params.memberId) });
  });

  updateMine = asyncHandler(async (req: Request, res: Response) => {
    sendResponse({ res, data: await this.service.saveMine(req, req.body) });
  });

  completeOnboarding = asyncHandler(async (req: Request, res: Response) => {
    sendResponse({ res, data: await this.service.completeOnboarding(req, req.body) });
  });

  getAiConsent = asyncHandler(async (req: Request, res: Response) => {
    sendResponse({ res, data: await this.service.getAiConsent(req) });
  });

  setAiConsent = asyncHandler(async (req: Request, res: Response) => {
    sendResponse({ res, data: await this.service.setAiConsent(req, req.body.consent) });
  });

  listAiConsentedMembers = asyncHandler(async (req: Request, res: Response) => {
    sendResponse({ res, data: await this.service.listAiConsentedMembers(req) });
  });

  getGeminiConsent = asyncHandler(async (req: Request, res: Response) => {
    sendResponse({ res, data: await this.service.getGeminiConsent(req) });
  });

  setGeminiConsent = asyncHandler(async (req: Request, res: Response) => {
    sendResponse({ res, data: await this.service.setGeminiConsent(req, req.body.consent) });
  });

  listGeminiConsentedMembers = asyncHandler(async (req: Request, res: Response) => {
    sendResponse({ res, data: await this.service.listGeminiConsentedMembers(req) });
  });
}
