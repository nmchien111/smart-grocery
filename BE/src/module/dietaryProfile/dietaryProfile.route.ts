import { zodValidate } from "@/shared/middleware/validation.middleware";
import { Router } from "express";
import { inject, injectable } from "inversify";
import {
  CreateDietaryProfileSchema,
  UpdateDietaryProfileSchema,
  DietaryProfileQuerySchema,
  DietaryProfileParamsSchema,
  PersonalDietaryProfileSchema,
  DietaryAiConsentSchema,
  DietaryMemberParamsSchema,
  DietaryOnboardingSchema,
} from "./dietaryProfile.validator";
import { DIETARY_PROFILE_TYPES } from "./dietaryProfile.types";
import { DietaryProfileController } from "./dietaryProfile.controller";
import { permissionMiddleware, requireSystemAdmin } from "@/shared/middleware/permission.middleware";

@injectable()
export class DietaryProfileRouter {
  private router: Router;

  constructor(
    @inject(DIETARY_PROFILE_TYPES.DietaryProfileController)
    private dietaryProfileController: DietaryProfileController,
  ) {
    this.router = Router();
    this.initializeRoutes();
  }

  private initializeRoutes(): void {
    this.router.use((_req, res, next) => {
      res.set("Cache-Control", "no-store");
      next();
    });
    this.router.get("/me", this.dietaryProfileController.getMine);
    this.router.post(
      "/me/onboarding",
      zodValidate(DietaryOnboardingSchema, "body"),
      this.dietaryProfileController.completeOnboarding,
    );
    this.router.get("/me/ai-consent", this.dietaryProfileController.getAiConsent);
    this.router.put("/me/ai-consent", zodValidate(DietaryAiConsentSchema, "body"), this.dietaryProfileController.setAiConsent);
    this.router.get("/consented-members", this.dietaryProfileController.listAiConsentedMembers);
    this.router.get("/me/gemini-consent", this.dietaryProfileController.getGeminiConsent);
    this.router.put("/me/gemini-consent", zodValidate(DietaryAiConsentSchema, "body"), this.dietaryProfileController.setGeminiConsent);
    this.router.get("/gemini-consented-members", this.dietaryProfileController.listGeminiConsentedMembers);
    this.router.get(
      "/members/:memberId",
      zodValidate(DietaryMemberParamsSchema, "params"),
      this.dietaryProfileController.getForMember,
    );
    this.router.put(
      "/me",
      zodValidate(PersonalDietaryProfileSchema, "body"),
      this.dietaryProfileController.updateMine,
    );

    this.router.use(requireSystemAdmin);

    this.router.get(
      "/",
      permissionMiddleware("dietaryProfile", "read"),
      zodValidate(DietaryProfileQuerySchema, "query"),
      this.dietaryProfileController.getAllWithPagination,
    );

    this.router.post(
      "/",
      permissionMiddleware("dietaryProfile", "create"),
      zodValidate(CreateDietaryProfileSchema, "body"),
      this.dietaryProfileController.create,
    );

    this.router.get(
      "/:id",
      permissionMiddleware("dietaryProfile", "read"),
      zodValidate(DietaryProfileParamsSchema, "params"),
      this.dietaryProfileController.getById,
    );

    this.router.put(
      "/:id",
      permissionMiddleware("dietaryProfile", "update"),
      zodValidate(DietaryProfileParamsSchema, "params"),
      zodValidate(UpdateDietaryProfileSchema, "body"),
      this.dietaryProfileController.update,
    );

    this.router.delete(
      "/:id",
      permissionMiddleware("dietaryProfile", "delete"),
      zodValidate(DietaryProfileParamsSchema, "params"),
      this.dietaryProfileController.delete,
    );
  }

  public getRouter(): Router {
    return this.router;
  }
}
