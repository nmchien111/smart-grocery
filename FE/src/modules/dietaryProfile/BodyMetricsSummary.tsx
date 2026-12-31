import { Alert, Button } from "antd";
import { useLanguage } from "@/shared/contexts/LanguageContext";
import { calculateBmi, calculateDailyCalories, getBmiCategory, type BodyMetrics } from "./bodyMetrics";

export function BodyMetricsSummary({ onApply, ...metrics }: BodyMetrics & { onApply?: (calories: number) => void }) {
  const { t } = useLanguage();
  const bmi = calculateBmi(metrics);
  if (bmi === null) return null;
  const calories = calculateDailyCalories(metrics);

  return (
    <Alert
      className="mb-4"
      type="success"
      message={`BMI: ${bmi} (${t(`metrics.${getBmiCategory(bmi)}`)})`}
      description={
        <>
          <div>
            {calories === null ? t("metrics.caloriesUnavailable") : `${t("metrics.calories")}: ${calories} kcal`}
          </div>
          <div className="text-xs text-slate-500">{t("metrics.disclaimer")}</div>
          {calories !== null && onApply && (
            <Button type="link" className="!px-0" onClick={() => onApply(calories)}>{t("metrics.apply")}</Button>
          )}
        </>
      }
    />
  );
}
