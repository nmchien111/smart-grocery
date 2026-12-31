import { Checkbox, Form, FormInstance, Select } from "antd";
import { useEffect, useMemo, useState } from "react";
import "./PermissionSelect.css";
import { ChevronDownIcon } from "@heroicons/react/24/outline";
import {
  getPermissionOptions,
  Module,
  moduleMap,
  moduleMapEn,
  permissionMap,
  permissionMapEn,
} from "@/shared/constants/permission";
import { CLASSNAME } from "@/shared/constants/ui";
import { useLanguage } from "@/shared/contexts/LanguageContext";

interface PermissionSelectProps {
  module: Module;
  form: FormInstance;
  disabled?: boolean;
}

const PermissionSelect: React.FC<PermissionSelectProps> = ({ module, form, disabled = false }) => {
  const { language } = useLanguage();
  const permissionOptions = useMemo(() => getPermissionOptions(module), [module]);
  const localizedPermissionOptions = useMemo(
    () =>
      permissionOptions?.map((option) => ({
        ...option,
        label:
          language === "en"
            ? permissionMapEn[option.value]
            : permissionMap[option.value],
      })),
    [language, permissionOptions],
  );

  const allPermissionValues = useMemo(
    () => permissionOptions?.filter((opt) => opt.value).map((opt) => opt.value) || [],
    [permissionOptions],
  );

  const watchedModuleValue = Form.useWatch(module, form);
  const moduleValue: string[] = useMemo(
    () => watchedModuleValue || [],
    [watchedModuleValue],
  );

  const [checked, setChecked] = useState(false);
  const [indeterminate, setIndeterminate] = useState(false);

  useEffect(() => {
    if (!moduleValue || moduleValue.length === 0) {
      setChecked(false);
      setIndeterminate(false);
    } else if (
      moduleValue.length >= allPermissionValues.length &&
      allPermissionValues.every((p) => moduleValue.includes(p))
    ) {
      setChecked(true);
      setIndeterminate(false);
    } else {
      setChecked(false);
      setIndeterminate(true);
    }
  }, [moduleValue, allPermissionValues]);

  useEffect(() => {
    if (moduleValue.length === 0 || moduleValue.includes("read")) return;

    form.setFieldValue(module, [...moduleValue, "read"]);
  }, [moduleValue, form, module]);

  const handleCheckboxChange = (checked: boolean) => {
    setChecked(checked);
    setIndeterminate(false);

    form.setFieldValue(module, checked ? allPermissionValues : []);
  };

  const handleTagPlaceholder = () => {
    if (!moduleValue.length) return language === "en" ? "No access" : "Không có";

    if (moduleValue.length === allPermissionValues.length) {
      return language === "en" ? "Full access" : "Toàn quyền";
    }

    return (permissionOptions || [])
      .map((opt) => opt.value)
      .filter((val) => moduleValue.includes(val))
      .map((key) =>
        language === "en"
          ? permissionMapEn[key]
          : permissionMap[key],
      )
      .filter(Boolean)
      .join(", ");
  };

  if (!permissionOptions) return null;

  return (
    <div key={module} className="flex flex-wrap items-center gap-x-3 gap-y-2 group">
      {/* LEFT */}
      <div className="flex items-center gap-2 justify-between grow-[999] basis-44 min-w-0">
        <label
          className="min-w-[140px] max-w-[220px] truncate group-hover:text-blue-500"
          title={language === "en" ? moduleMapEn[module] : moduleMap[module]}
        >
          {language === "en" ? moduleMapEn[module] : moduleMap[module]}
        </label>

        <Checkbox
          className="permission-checkbox shrink-0"
          checked={checked}
          indeterminate={indeterminate}
          onChange={(e) => handleCheckboxChange(e.target.checked)}
          disabled={disabled}
        />
      </div>

      {/* RIGHT */}
      <div className="relative select-none cursor-pointer grow basis-52">
        <Form.Item name={module} noStyle>
          <Select
            mode="multiple"
            tagRender={() => <></>}
            options={localizedPermissionOptions}
            className={`w-full ${CLASSNAME.inputHeight} cursor-pointer`}
            suffixIcon={<ChevronDownIcon className="h-3.5" />}
            disabled={disabled}
          />
        </Form.Item>

        <div className="absolute w-full h-full top-0 left-3 flex items-center pointer-events-none text-sm text-gray-700 dark:text-slate-300">
          {handleTagPlaceholder()}
        </div>
      </div>
    </div>
  );
};

export default PermissionSelect;
