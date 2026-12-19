import { Select } from "antd";
import { SelectProps } from "antd/lib";
import { ChevronDownIcon } from "@heroicons/react/24/outline";
import { removeVietnameseTones } from "@/shared/utils/search.util";
import { genderOptions } from "@/shared/constants/option/gender";

const GenderSelect: React.FC<SelectProps> = ({ ...rest }) => {
  return (
    <Select
      showSearch
      allowClear
      placeholder="Giới tính"
      suffixIcon={<ChevronDownIcon className="h-3.5" />}
      options={genderOptions}
      filterOption={(input, option) =>
        removeVietnameseTones(option?.label as string).includes(removeVietnameseTones(input))
      }
      {...rest}
    />
  );
};

export default GenderSelect;
