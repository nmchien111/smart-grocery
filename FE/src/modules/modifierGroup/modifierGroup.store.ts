import { createBaseStore } from "@/shared/base/createBaseStore";
import { ModifierGroup, ModifierGroupQuery } from "./modifierGroup.model";
import { apiEndpoint } from "@/shared/constants/apiEndpoint";

export const useModifierGroupStore = createBaseStore<ModifierGroup, ModifierGroupQuery>({
  key: "modifierGroups",
  apiUrl: apiEndpoint.modifierGroup.base,
  permissionModule: "modifierGroup",
});
