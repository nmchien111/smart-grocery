import { CheckIcon, GlobeAltIcon, MoonIcon, SunIcon } from "@heroicons/react/24/outline";
import { useGlobalData } from "@/shared/hooks/useGlobalData";
import { ThemeMode } from "@/shared/interfaces/common";
import { useLanguage, type Language } from "@/shared/contexts/LanguageContext";

const themeOptions: {
  value: ThemeMode;
  labelKey: string;
  descriptionKey: string;
  icon: typeof SunIcon;
}[] = [
  { value: "light", labelKey: "settings.light", descriptionKey: "settings.lightDescription", icon: SunIcon },
  { value: "dark", labelKey: "settings.dark", descriptionKey: "settings.darkDescription", icon: MoonIcon },
];

const languageOptions: { value: Language; label: string }[] = [
  { value: "vi", label: "Tiếng Việt" },
  { value: "en", label: "English" },
];

export const SettingPage = () => {
  const { themeMode, handleSetThemeMode } = useGlobalData();
  const { language, setLanguage, t } = useLanguage();

  return (
    <div className="mx-auto w-full max-w-xl p-4 md:p-6">
      <fieldset>
        <legend className="text-lg font-semibold text-[var(--text-primary)]">{t("settings.appearance")}</legend>
        <p className="mb-4 mt-1 text-sm text-secondary">
          {t("settings.appearanceDescription")}
        </p>
        <div className="space-y-3">
          {themeOptions.map(({ value, labelKey, descriptionKey, icon: ThemeIcon }) => (
            <label
              key={value}
              className="flex min-h-[72px] cursor-pointer items-center gap-3 rounded-xl border border-[var(--color-border)] bg-panel p-4 focus-within:ring-2 focus-within:ring-blue-500"
            >
              <input
                type="radio"
                name="theme"
                value={value}
                checked={themeMode === value}
                onChange={() => handleSetThemeMode(value)}
                className="sr-only"
              />
              <ThemeIcon className="h-6 w-6 shrink-0 text-primary" aria-hidden="true" />
              <span className="flex-1">
                <span className="block font-medium text-[var(--text-primary)]">{t(labelKey)}</span>
                <span className="block text-sm text-secondary">{t(descriptionKey)}</span>
              </span>
              {themeMode === value && (
                <CheckIcon className="h-5 w-5 shrink-0 text-blue-600" aria-hidden="true" />
              )}
            </label>
          ))}
        </div>
      </fieldset>
      <fieldset className="mt-8">
        <legend className="text-lg font-semibold text-[var(--text-primary)]">{t("common.language")}</legend>
        <p className="mb-1 mt-1 text-sm text-secondary">{t("settings.languageDescription")}</p>
        <p className="mb-4 text-sm text-secondary">{t("settings.languageNote")}</p>
        <div className="space-y-3">
          {languageOptions.map(({ value, label }) => (
            <label
              key={value}
              className="flex min-h-[64px] cursor-pointer items-center gap-3 rounded-xl border border-[var(--color-border)] bg-panel p-4 focus-within:ring-2 focus-within:ring-blue-500"
            >
              <input
                type="radio"
                name="language"
                value={value}
                checked={language === value}
                onChange={() => setLanguage(value)}
                className="sr-only"
              />
              <GlobeAltIcon className="h-6 w-6 shrink-0 text-primary" aria-hidden="true" />
              <span className="flex-1 font-medium text-[var(--text-primary)]">{label}</span>
              {language === value && (
                <CheckIcon className="h-5 w-5 shrink-0 text-blue-600" aria-hidden="true" />
              )}
            </label>
          ))}
        </div>
      </fieldset>
    </div>
  );
};
