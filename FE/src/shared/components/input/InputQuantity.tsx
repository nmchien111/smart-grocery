import { forwardRef } from "react";
import { InputNumber } from "antd";
import { useGlobalData } from "@/shared/hooks/useGlobalData";
import { formatQuantity } from "@/shared/utils/number.util";
import { CLASSNAME } from "@/shared/constants/ui";

interface InputQuantityProps {
  value?: number;
  onChange?: (value: number) => void;
  min?: number;
  max?: number;
  className?: string;
  disabled?: boolean;
  placeholder?: string;
  notRightAlign?: boolean;
  prefix?: React.ReactNode;
  sunfix?: React.ReactNode;
}

export const InputQuantity = forwardRef<any, InputQuantityProps>(
  (
    {
      value,
      onChange,
      min,
      max,
      className,
      disabled = false,
      placeholder = "",
      notRightAlign = false,
      prefix,
      sunfix,
    },
    ref,
  ) => {
    const { format } = useGlobalData();

    return (
      <InputNumber
        ref={ref}
        value={value}
        onChange={(val) => onChange?.(val || 0)}
        min={min}
        max={max}
        formatter={(val) => (val ? formatQuantity(Number(val), format) : "")}
        parser={(val) => {
          if (!val) return 0;

          const { decimalSeparator = ".", thousandSeparator = "," } = format?.numberFormat || {};

          let sanitized = val.replace(new RegExp(`\\${thousandSeparator}`, "g"), "");

          if (decimalSeparator !== ".") {
            sanitized = sanitized.replace(new RegExp(`\\${decimalSeparator}`), ".");
          }

          const parsed = Number(sanitized);
          return isNaN(parsed) ? 0 : parsed;
        }}
        className={`w-full ${CLASSNAME.inputHeight} flex items-center ${className} ${notRightAlign ? "not-right" : ""}`}
        disabled={disabled}
        placeholder={placeholder}
        prefix={prefix}
        suffix={sunfix}
      />
    );
  },
);

InputQuantity.displayName = "InputQuantity";
