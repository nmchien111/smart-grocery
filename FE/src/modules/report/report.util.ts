import { Attribute } from "../attribute";
import { Report } from "./report.model";

export const collectReportUnit = (data?: Report | null): Attribute[] => {
  if (!data) return [];

  const units: Attribute[] = [];

  if (data.baseUnit) {
    units.push(data.baseUnit);
  }

  (data.extraUnits || []).forEach((extraUnit) => {
    if (extraUnit.unit) {
      units.push(extraUnit.unit);
    }
  });

  return units;
};
