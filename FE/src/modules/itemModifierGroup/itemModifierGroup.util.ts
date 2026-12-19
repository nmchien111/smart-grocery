import { ModifierGroup } from "../modifierGroup";
import { ItemModifierGroup } from "./itemModifierGroup.model";

export function collectModifierGroup(data?: ItemModifierGroup[]): ModifierGroup[] {
  const modifierGroups: ModifierGroup[] = [];

  data?.forEach((item) => {
    if (item.modifierGroup) {
      modifierGroups.push(item.modifierGroup);
    }
  });

  return modifierGroups;
}
