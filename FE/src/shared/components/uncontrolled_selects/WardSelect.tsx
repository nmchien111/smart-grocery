import { Select } from "antd";
import { SelectProps } from "antd/lib";
import { ChevronDownIcon } from "@heroicons/react/24/outline";

const WardSelect: React.FC<SelectProps> = ({ ...rest }) => {
  return (
    <Select
      showSearch
      allowClear
      placeholder="Chọn phường/xã"
      suffixIcon={<ChevronDownIcon className="h-3.5" />}
      {...rest}
    />
  );
};

export default WardSelect;
