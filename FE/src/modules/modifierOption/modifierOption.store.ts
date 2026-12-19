import { createBaseStore } from "@/shared/base/createBaseStore";
import { ModifierOption, ModifierOptionQuery } from "./modifierOption.model";
import { apiEndpoint } from "@/shared/constants/apiEndpoint";

export const useModifierOptionStore = createBaseStore<ModifierOption, ModifierOptionQuery>({
  key: "modifierOptions",
  apiUrl: apiEndpoint.modifierGroup.option,
  permissionModule: "modifierGroup",
});
