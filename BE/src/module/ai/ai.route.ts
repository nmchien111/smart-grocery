import { Router } from "express";
import { inject, injectable } from "inversify";
import { permissionMiddleware } from "@/shared/middleware/permission.middleware";
import { AiController } from "./ai.controller";
import { AI_TYPES } from "./ai.types";

@injectable()
export class AiRouter {
  private router: Router;

  constructor(
    @inject(AI_TYPES.AiController) private readonly controller: AiController,
  ) {
    this.router = Router();
    this.initRoutes();
  }

  private initRoutes(): void {
    this.router.post(
      "/suggest-recipes",
      permissionMiddleware("ai", "read"),
      this.controller.suggestRecipes,
    );
  }

  public getRouter(): Router {
    return this.router;
  }
}
