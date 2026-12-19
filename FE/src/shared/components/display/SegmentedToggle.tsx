export type SegmentedOption<T extends string> = {
  label: string;
  value: T;
};

interface SegmentedToggleProps<T extends string> {
  value: T;
  onChange: (val: T) => void;
  options: SegmentedOption<T>[];
  className?: string;
}

export function SegmentedToggle<T extends string>({
  value,
  onChange,
  options,
  className = "",
}: SegmentedToggleProps<T>) {
  const activeIndex = options.findIndex((opt) => opt.value === value);
  const widthPercent = 100 / options.length;

  return (
    <div className={`relative flex p-1 bg-gray-100 dark:bg-gray-800 rounded-full ${className}`}>
      {/* Sliding Pill */}
      <div
        className="absolute top-1 bottom-1 left-1 bg-white dark:bg-gray-700 rounded-full shadow-sm transition-all duration-300 ease-in-out"
        style={{
          width: `calc(${widthPercent}% - 4px)`,
          transform: `translateX(${activeIndex * 100}%)`,
        }}
      />

      {options.map((opt) => (
        <button
          key={opt.value}
          type="button"
          onClick={() => onChange(opt.value)}
          className={`relative z-10 flex-1 py-2 text-sm font-semibold transition-colors duration-300
        ${
          value === opt.value
            ? "text-blue-700 dark:text-blue-300"
            : "text-gray-500 dark:text-gray-300"
        }`}
        >
          {opt.label}
        </button>
      ))}
    </div>
  );
}
