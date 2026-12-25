import { injectable, inject } from "inversify";
import { Request } from "express";
import { BaseService } from "@/shared/base/BaseService";
import { UnitRepository } from "./unit.repository";
import { Unit } from "@/database/models/Unit";
import { DeepPartial, EntityManager } from "typeorm";
import { AuthUtils } from "@/shared/utils/auth.utils";
import { UNIT_TYPES } from "./unit.types";
import { BadRequestError, ForbiddenError } from "@/shared/types/errors";
import { ErrorsMessages } from "@/shared/constants/errors";
import { isSystemAdmin } from "@/shared/middleware/permission.middleware";

@injectable()
export class UnitService extends BaseService<Unit> {
  protected repository: UnitRepository;
  protected uniqueFields: (keyof Unit)[] = [

  ];
  protected searchableFields = ["name", "code", "phone", "email"];

  constructor(
    @inject(UNIT_TYPES.UnitRepository)
    repository: UnitRepository,
  ) {
    super();
    this.repository = repository;
  }


}
