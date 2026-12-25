import { injectable, inject } from "inversify";
import { NextFunction, Request, Response } from "express";
import { UnitService } from "./unit.service";
import { BaseController } from "@/shared/base/BaseController";
import { UNIT_TYPES } from "./unit.types";
import { Unit } from "@/database/models/Unit";
import { File } from "@/database/models/File";
import { FileCategoryEnum } from "@/shared/constants/enum";



@injectable()
export class UnitController extends BaseController<Unit> {
  protected service: UnitService;
  constructor(@inject(UNIT_TYPES.UnitService) service: UnitService) {
    super();
    this.service = service;
  }


}
