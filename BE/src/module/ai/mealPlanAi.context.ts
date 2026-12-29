import { EntityManager, In, IsNull } from "typeorm";
import { HouseholdMember } from "@/database/models/HouseholdMember";
import { UserDietaryProfile } from "@/database/models/UserDietaryProfile";
import { User } from "@/database/models/User";
import { Recipe } from "@/database/models/Recipe";
import { DietTypeEnum } from "@/shared/constants/enum";
import { ConflictError, ForbiddenError } from "@/shared/types/errors";

interface ProfileSelection {
  includeOwnDietaryProfile: boolean;
  consentedMemberIds: string[];
}

export interface DietaryConstraints {
  exclusions: string[];
  dietTypes: DietTypeEnum[];
  missingOrUnconfirmed: boolean;
}

export const recipeContextSelect = {
  id: true,
  name: true,
  servings: true,
  ingredients: {
    id: true,
    ingredientId: true,
    unitId: true,
    quantity: true,
    isOptional: true,
    ingredient: { id: true, name: true, baseUnitId: true },
    unit: { id: true, name: true },
  },
} as const;

function normalized(value: string): string {
  return value.normalize("NFKC").toLocaleLowerCase("vi-VN").trim();
}

export async function getDietaryConstraints(
  manager: EntityManager,
  userId: string,
  householdId: string,
  selection: ProfileSelection,
  lock = false,
): Promise<DietaryConstraints> {
  const userIds = selection.includeOwnDietaryProfile ? [userId] : [];
  for (const id of [...selection.consentedMemberIds].sort()) {
    const member = await manager.findOne(HouseholdMember, {
      where: { id, householdId, leftAt: IsNull(), deletedAt: IsNull(), geminiDietaryConsent: true },
      select: { id: true, userId: true },
      ...(lock ? { lock: { mode: "pessimistic_read" as const } } : {}),
    });
    if (!member || member.userId === userId) {
      throw new ForbiddenError("Không thể sử dụng hồ sơ của một hoặc nhiều thành viên đã chọn");
    }
    userIds.push(member.userId);
  }

  const exclusions = new Set<string>();
  const dietTypes = new Set<DietTypeEnum>();
  let missingOrUnconfirmed = false;
  for (const profileUserId of userIds.sort()) {
    if (lock) {
      const user = await manager.findOne(User, {
        where: { id: profileUserId },
        select: { id: true },
        lock: { mode: "pessimistic_read" },
      });
      if (!user) throw new ConflictError("Thông tin thành viên đã thay đổi");
    }
    const profiles = await manager.find(UserDietaryProfile, {
      where: { userId: profileUserId, householdId: IsNull() },
      select: { id: true, dietType: true, allergies: true, allergiesConfirmed: true, dislikedIngredients: true },
      take: 2,
    });
    if (profiles.length > 1) throw new ConflictError("Hồ sơ cá nhân cần được đối soát");
    const profile = lock && profiles[0]
      ? await manager.findOne(UserDietaryProfile, {
        where: { id: profiles[0].id, userId: profileUserId, householdId: IsNull() },
        select: { id: true, dietType: true, allergies: true, allergiesConfirmed: true, dislikedIngredients: true },
        lock: { mode: "pessimistic_read" },
      })
      : profiles[0];
    if (lock && profiles[0] && !profile) throw new ConflictError("Hồ sơ đã thay đổi");
    if (!profile) {
      missingOrUnconfirmed = true;
      continue;
    }
    if (!profile.allergiesConfirmed) missingOrUnconfirmed = true;
    for (const value of [...profile.allergies, ...profile.dislikedIngredients]) {
      const name = normalized(value);
      if (name) exclusions.add(name);
    }
    if (profile.dietType !== DietTypeEnum.NORMAL) dietTypes.add(profile.dietType);
  }
  return { exclusions: [...exclusions].sort(), dietTypes: [...dietTypes].sort(), missingOrUnconfirmed };
}

export function recipeAllowed(recipe: Recipe, constraints: DietaryConstraints): boolean {
  return !(recipe.ingredients ?? []).some((entry) => {
    const name = entry.ingredient?.name;
    return !!name && constraints.exclusions.some((excluded) => normalized(name).includes(excluded));
  });
}

export async function getRecipesByIds(manager: EntityManager, ids: string[]): Promise<Recipe[]> {
  const recipes = await manager.find(Recipe, {
    where: { id: In([...new Set(ids)]) },
    select: recipeContextSelect,
    relations: { ingredients: { ingredient: true, unit: true } },
  });
  if (recipes.length !== new Set(ids).size) {
    throw new ConflictError("Một hoặc nhiều công thức không còn khả dụng");
  }
  return recipes;
}
