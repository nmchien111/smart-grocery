import React, { forwardRef } from "react";
import { InputNumber } from "antd";
import { useGlobalData } from "@/shared/hooks/useGlobalData";
import { formatMoney } from "@/shared/utils/number.util";
import { CLASSNAME } from "@/shared/constants/ui";

interface InputMoneyProps {
  value?: number;
  onChange?: (value: number) => void;
  min?: number;
  max?: number;
  className?: string;
  disabled?: boolean;
  placeholder?: string;
  notRightAlign?: boolean;
  onPressEnter?: React.KeyboardEventHandler<HTMLInputElement>;
  onBlur?: React.FocusEventHandler<HTMLInputElement>;
}

export const InputMoney = forwardRef<any, InputMoneyProps>(
  (
    {
      value,
      onChange,
      min = 0,
      max,
      className,
      disabled,
      placeholder = "",
      notRightAlign = false,
      onPressEnter,
      onBlur,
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
        formatter={(val) => (val ? formatMoney(Number(val), format).replace("₫", "").trim() : "")}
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
        disabled={disabled}
        placeholder={placeholder}
        onBlur={onBlur}
        precision={0}
        className={`w-full ${CLASSNAME.inputHeight} flex items-center ${className} ${notRightAlign ? "not-right" : ""}`}
        controls={false}
        step={1}
        onPressEnter={onPressEnter}
      />
    );
  },
);

InputMoney.displayName = "InputMoney";
