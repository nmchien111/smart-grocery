import { CheckIcon, FolderIcon, XMarkIcon } from "@heroicons/react/24/outline";
import { Button, Spin } from "antd";
import React from "react";
import clsx from "clsx";
import { CLASSNAME } from "@/shared/constants/ui";

interface SubmitButtonProps {
  type?: "primary" | "default";
  size?: "small" | "middle" | "large";
  disabledCancel?: boolean;
  disabledSubmit?: boolean;
  loading?: boolean;
  cancelText?: string;
  submitText?: string;
  cancelIcon?: React.ReactNode;
  submitIcon?: React.ReactNode;
  onCancel?: () => void;
  onSubmit?: () => void;
}

const sizeConfig = {
  small: {
    button: "h-7 px-2 text-xs md:min-w-16",
    icon: "w-3.5 h-3.5",
  },
  middle: {
    button: `${CLASSNAME.inputHeight} px-3 text-sm md:min-w-20`,
    icon: "w-4 h-4",
  },
  large: {
    button: "h-10 px-4 text-base md:min-w-24",
    icon: "w-5 h-5",
  },
};

const SubmitButton: React.FC<SubmitButtonProps> = ({
  type = "primary",
  size = "middle",
  disabledCancel,
  disabledSubmit,
  loading,
  cancelText = "Hủy",
  submitText = "Lưu",
  cancelIcon,
  submitIcon,
  onCancel,
  onSubmit,
}) => {
  const cfg = sizeConfig[size];

  if (type === "default") {
    return (
      <div className="flex w-[72px] justify-center gap-2">
        <button
          type="submit"
          disabled={loading}
          className="flex items-center justify-center p-0 text-green-400 hover:text-green-600 transition-colors ease-in-out disabled:opacity-50"
        >
          {loading ? <Spin size="small" /> : <CheckIcon className="h-6 w-6" />}
        </button>
        <button
          type="button"
          onClick={onCancel}
          className="flex items-center justify-center p-0 text-red-400 hover:text-red-600 transition-colors ease-in-out disabled:opacity-50"
        >
          <XMarkIcon className="h-6 w-6" />
        </button>
      </div>
    );
  }

  return (
    <div className="flex gap-3 flex-shrink-0">
      <Button
        key="cancel"
        htmlType="button"
        disabled={disabledCancel}
        onClick={onCancel}
        className={clsx(cfg.button, "flex items-center gap-1")}
      >
        {cancelIcon || <XMarkIcon className={cfg.icon} />}
        <span className="mb-0.5">{cancelText}</span>
      </Button>

      <Button
        key="save"
        type="primary"
        htmlType="submit"
        disabled={disabledSubmit}
        onClick={onSubmit}
        loading={loading}
        className={clsx(cfg.button, "flex items-center gap-1")}
      >
        {submitIcon || <FolderIcon className={cfg.icon} />}
        <span className="mb-0.5">{submitText}</span>
      </Button>
    </div>
  );
};

export default SubmitButton;
