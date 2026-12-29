import { injectable, inject } from "inversify";
import { Request } from "express";
import { BaseService } from "@/shared/base/BaseService";
import { DietaryProfileRepository } from "./dietaryProfile.repository";
import { UserDietaryProfile } from "@/database/models/UserDietaryProfile";
import { EntityManager, IsNull, Not } from "typeorm";
import { GenderEnum } from "@/shared/constants/enum";
import { toBirthDate } from "@/shared/utils/birthDate";
import { DIETARY_PROFILE_TYPES } from "./dietaryProfile.types";
import { ConflictError, NotFoundError, UnauthorizedError } from "@/shared/types/errors";
import { User } from "@/database/models/User";
import { DietaryOnboardingDto, PersonalDietaryProfileDto } from "./dietaryProfile.validator";
import { HouseholdMember } from "@/database/models/HouseholdMember";
import { getShoppingHouseholdId } from "@/module/shoppingList/shoppingList.access";
import DatabaseConfig from "@/config/database";

const personalFields = {
  id: true,
  dietType: true,
  allergies: true,
  allergiesConfirmed: true,
  dislikedIngredients: true,
  calorieTarget: true,
  heightCm: true,
  weightKg: true,
  activityLevel: true,
} as const;

type PersonalDietaryProfile = Pick<UserDietaryProfile, keyof typeof personalFields>;

@injectable()
export class DietaryProfileService extends BaseService<UserDietaryProfile> {
  protected repository: DietaryProfileRepository;
  protected uniqueFields: (keyof UserDietaryProfile)[] = [];
  protected searchableFields = [];

  constructor(
    @inject(DIETARY_PROFILE_TYPES.DietaryProfileRepository)
    repository: DietaryProfileRepository,
  ) {
    super();
    this.repository = repository;
  }

  private getUserId(req: Request): string {
    if (!req.user?.userId) throw new UnauthorizedError("Authentication required");
    return req.user.userId;
  }

  async findMine(req: Request): Promise<PersonalDietaryProfile | null> {
    return this.findPersonal(this.getUserId(req));
  }

  async findForMember(req: Request, memberId: string): Promise<PersonalDietaryProfile | null> {
    const userId = this.getUserId(req);
    const householdId = await getShoppingHouseholdId(DatabaseConfig.manager, userId);
    const member = await DatabaseConfig.manager.findOne(HouseholdMember, {
      where: { id: memberId, householdId, leftAt: IsNull(), deletedAt: IsNull() },
      select: { id: true, userId: true },
    });
    if (!member) throw new NotFoundError("Không tìm thấy thành viên trong gia đình");
    return this.findPersonal(member.userId);
  }

  private async findPersonal(userId: string): Promise<PersonalDietaryProfile | null> {
    const profiles = await this.repository.getRepository().find({
      where: { userId, householdId: IsNull() },
      select: personalFields,
      take: 2,
    });
    if (profiles.length > 1) {
      throw new ConflictError("Có nhiều hồ sơ ăn uống cá nhân; cần đối soát dữ liệu.");
    }
    return profiles[0] ?? null;
  }

  async saveMine(req: Request, data: PersonalDietaryProfileDto): Promise<PersonalDietaryProfile> {
    const userId = this.getUserId(req);
    return this.repository.getRepository().manager.transaction(async (manager) => {
      await this.lockUser(manager, userId);
      return this.upsertPersonal(manager, userId, data);
    });
  }

  async completeOnboarding(req: Request, data: DietaryOnboardingDto): Promise<{ dob: Date; gender: GenderEnum }> {
    const userId = this.getUserId(req);
    const { dob, gender, ...profile } = data;
    return this.repository.getRepository().manager.transaction(async (manager) => {
      const user = await this.lockUser(manager, userId);
      if (!user.onboardingRequired) throw new ConflictError("Thông tin ban đầu đã được khai báo");
      await this.upsertPersonal(manager, userId, profile);
      const birthDate = toBirthDate(dob);
      await manager.getRepository(User).update(userId, { dob: birthDate, gender, onboardingRequired: false });
      return { dob: birthDate, gender };
    });
  }

  private async lockUser(manager: EntityManager, userId: string) {
    const user = await manager.getRepository(User).findOne({
      where: { id: userId },
      select: { id: true, onboardingRequired: true },
      lock: { mode: "pessimistic_write" },
    });
    if (!user) throw new UnauthorizedError("User not found");
    return user;
  }

  private async upsertPersonal(
    manager: EntityManager,
    userId: string,
    data: Partial<PersonalDietaryProfileDto>,
  ): Promise<PersonalDietaryProfile> {
    const profiles = manager.getRepository(UserDietaryProfile);
    const existing = await profiles.find({
      where: { userId, householdId: IsNull() },
      select: { id: true },
      take: 2,
    });
    if (existing.length > 1) {
      throw new ConflictError("Có nhiều hồ sơ ăn uống cá nhân; cần đối soát dữ liệu.");
    }
    if (existing[0]) {
      const locked = await profiles.findOne({
        where: { id: existing[0].id, userId, householdId: IsNull() },
        select: { id: true },
        lock: { mode: "pessimistic_write" },
      });
      if (!locked) throw new ConflictError("Hồ sơ đã thay đổi; vui lòng tải lại.");
    }
    const profile = profiles.create({
      ...data,
      ...(existing[0] ? { id: existing[0].id } : { userId, householdId: null, creatorId: userId }),
      updaterId: userId,
    });
    const saved = await profiles.save(profile);
    return profiles.findOneOrFail({ where: { id: saved.id, userId, householdId: IsNull() }, select: personalFields });
  }

  async getAiConsent(req: Request): Promise<{ consent: boolean }> {
    const userId = this.getUserId(req);
    const householdId = await getShoppingHouseholdId(DatabaseConfig.manager, userId);
    const member = await DatabaseConfig.manager.findOneOrFail(HouseholdMember, {
      where: { userId, householdId, leftAt: IsNull(), deletedAt: IsNull() },
      select: { aiDietaryConsent: true },
    });
    return { consent: member.aiDietaryConsent };
  }

  async setAiConsent(req: Request, consent: boolean): Promise<{ consent: boolean }> {
    const userId = this.getUserId(req);
    return DatabaseConfig.transaction(async (manager) => {
      const householdId = await getShoppingHouseholdId(manager, userId);
      const member = await manager.findOne(HouseholdMember, {
        where: { userId, householdId, leftAt: IsNull(), deletedAt: IsNull() },
        lock: { mode: "pessimistic_write" },
      });
      if (!member) throw new ConflictError("Tư cách thành viên đã thay đổi");
      await manager.update(HouseholdMember, member.id, { aiDietaryConsent: consent });
      return { consent };
    });
  }

  async listAiConsentedMembers(req: Request): Promise<{ id: string; name: string }[]> {
    const userId = this.getUserId(req);
    const householdId = await getShoppingHouseholdId(DatabaseConfig.manager, userId);
    const members = await DatabaseConfig.manager.find(HouseholdMember, {
      where: { householdId, userId: Not(userId), leftAt: IsNull(), deletedAt: IsNull(), aiDietaryConsent: true },
      select: { id: true, user: { name: true } },
      relations: { user: true },
    });
    return members.map((member) => {
      if (!member.user) throw new ConflictError("Không thể tải thông tin thành viên");
      return { id: member.id, name: member.user.name };
    });
  }

  async getGeminiConsent(req: Request): Promise<{ consent: boolean }> {
    const userId = this.getUserId(req);
    const householdId = await getShoppingHouseholdId(DatabaseConfig.manager, userId);
    const member = await DatabaseConfig.manager.findOne(HouseholdMember, {
      where: { userId, householdId, leftAt: IsNull(), deletedAt: IsNull() },
      select: { geminiDietaryConsent: true },
    });
    if (!member) throw new ConflictError("Tư cách thành viên đã thay đổi");
    return { consent: member.geminiDietaryConsent };
  }

  async setGeminiConsent(req: Request, consent: boolean): Promise<{ consent: boolean }> {
    const userId = this.getUserId(req);
    return DatabaseConfig.transaction(async (manager) => {
      const householdId = await getShoppingHouseholdId(manager, userId);
      const member = await manager.findOne(HouseholdMember, {
        where: { userId, householdId, leftAt: IsNull(), deletedAt: IsNull() },
        lock: { mode: "pessimistic_write" },
      });
      if (!member) throw new ConflictError("Tư cách thành viên đã thay đổi");
      await manager.update(HouseholdMember, member.id, { geminiDietaryConsent: consent });
      return { consent };
    });
  }

  async listGeminiConsentedMembers(req: Request): Promise<{ id: string; name: string }[]> {
    const userId = this.getUserId(req);
    const householdId = await getShoppingHouseholdId(DatabaseConfig.manager, userId);
    const members = await DatabaseConfig.manager.find(HouseholdMember, {
      where: { householdId, userId: Not(userId), leftAt: IsNull(), deletedAt: IsNull(), geminiDietaryConsent: true },
      select: { id: true, user: { name: true } },
      relations: { user: true },
    });
    return members.map((member) => {
      if (!member.user) throw new ConflictError("Không thể tải thông tin thành viên");
      return { id: member.id, name: member.user.name };
    });
  }
}
