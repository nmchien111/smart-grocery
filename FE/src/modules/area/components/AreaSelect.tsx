import { SelectProps } from "@/shared/interfaces/common";
import { Area, AreaQuery } from "../area.model";
import { useAreaStore } from "../area.store";
import { DropdownColumn } from "@/shared/components/core/CustomSelectLayout";
import { SmartSelect } from "@/shared/components/core/SmartSelect";
import { useRemoteSelect } from "@/shared/hooks/useRemoteSelect";

const AreaSelect: React.FC<SelectProps<Area, AreaQuery>> = ({
  value,
  defaultData,
  query,
  onChange,
  onChangeData,
  onFocus,
  ...rest
}) => {
  const { list, loading, setKeywordTemp, unlock, handlePopupScroll } = useRemoteSelect<
    Area,
    AreaQuery
  >({
    defaultData,
    queryHook: useAreaStore,
    buildParams: ({ keyword, page, isLocked }) => ({
      ...(query || {}),
      keyword,
      page,
      size: 10,
      isLocked,
    }),
  });

  const handleChange = (id: string) => {
    onChange?.(id);
    const data = list.find((item) => item.id === id);
    onChangeData?.(data);
  };

  const columns: DropdownColumn<Area>[] = [
    { label: "Tên KV", dataIndex: "name", className: "w-64" },
    { label: "SL bàn", dataIndex: "tableCount", className: "w-20", dataType: "number" },
  ];

  return (
    <SmartSelect<Area>
      dataSource={list}
      columns={columns}
      value={value}
      onChange={handleChange}
      onPopupScroll={handlePopupScroll}
      placeholder="Chọn khu vực"
      loading={loading}
      onSearch={setKeywordTemp}
      onFocus={(e) => {
        unlock();
        onFocus?.(e);
      }}
      {...rest}
    />
  );
};

export default AreaSelect;
