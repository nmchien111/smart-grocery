import { injectable, inject } from "inversify";
import { NextFunction, Request, Response } from "express";
import { UserService } from "./user.service";
import { BaseController } from "@/shared/base/BaseController";
import { USER_TYPES } from "./user.types";
import { User } from "@/database/models/User";
import { File } from "@/database/models/File";
import { FileCategoryEnum } from "@/shared/constants/enum";

type UserWithFiles = User & Partial<Record<FileCategoryEnum | "other", File[]>>;

const toUserResponse = (user: UserWithFiles) => ({
  id: user.id,
  tempId: user.tempId,
  note: user.note,
  creatorId: user.creatorId,
  creatorSnapshot: user.creatorSnapshot,
  updaterId: user.updaterId,
  updaterSnapshot: user.updaterSnapshot,
  createdAt: user.createdAt,
  updatedAt: user.updatedAt,
  deletedAt: user.deletedAt,
  isDefault: user.isDefault,
  code: user.code,
  username: user.username,
  name: user.name,
  canLogin: user.canLogin,
  email: user.email,
  positionId: user.positionId,
  address: user.address,
  phone: user.phone,
  dob: user.dob,
  isActive: user.isActive,
  gender: user.gender,
  roleId: user.roleId,
  role: user.role,
  position: user.position,
  avatar: user.avatar,
  receipt: user.receipt,
  attachment: user.attachment,
  document: user.document,
  logo: user.logo,
  image: user.image,
  video: user.video,
  album: user.album,
  media: user.media,
  other: user.other,
});

@injectable()
export class UserController extends BaseController<User> {
  protected service: UserService;
  constructor(@inject(USER_TYPES.UserService) service: UserService) {
    super();
    this.service = service;
  }

  create = async (req: Request, res: Response, next: NextFunction) => {
    try {
      const user = await this.service.create(req.body, undefined, req);
      return res.status(201).json({
        success: true,
        data: toUserResponse(user),
        message: "Created successfully",
        statusCode: 201,
      });
    } catch (error) {
      next(error);
    }
  };
}
