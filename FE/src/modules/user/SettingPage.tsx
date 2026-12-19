import { CheckIcon, MoonIcon, SunIcon } from "@heroicons/react/24/outline";
import { useGlobalData } from "@/shared/hooks/useGlobalData";
import { ThemeMode } from "@/shared/interfaces/common";

const themeOptions: {
  value: ThemeMode;
  label: string;
  description: string;
  icon: typeof SunIcon;
}[] = [
  { value: "light", label: "Sáng", description: "Luôn sử dụng giao diện sáng", icon: SunIcon },
  { value: "dark", label: "Tối", description: "Luôn sử dụng giao diện tối", icon: MoonIcon },
];

export const SettingPage = () => {
  const { themeMode, handleSetThemeMode } = useGlobalData();

  return (
    <div className="mx-auto w-full max-w-xl p-4 md:p-6">
      <fieldset>
        <legend className="text-lg font-semibold text-[var(--text-primary)]">Giao diện</legend>
        <p className="mb-4 mt-1 text-sm text-secondary">
          Chọn giao diện phù hợp với bạn trên thiết bị này.
        </p>
        <div className="space-y-3">
          {themeOptions.map(({ value, label, description, icon: ThemeIcon }) => (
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
                <span className="block font-medium text-[var(--text-primary)]">{label}</span>
                <span className="block text-sm text-secondary">{description}</span>
              </span>
              {themeMode === value && (
                <CheckIcon className="h-5 w-5 shrink-0 text-blue-600" aria-hidden="true" />
              )}
            </label>
          ))}
        </div>
      </fieldset>
    </div>
  );
};
