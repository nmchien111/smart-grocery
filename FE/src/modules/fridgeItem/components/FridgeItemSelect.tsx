import { SelectProps } from "@/shared/interfaces/common";
import { FridgeItem, FridgeItemQuery } from "../fridgeItem.model";
import { useFridgeItemStore } from "../fridgeItem.store";
import { DropdownColumn } from "@/shared/components/core/CustomSelectLayout";
import { SmartSelect } from "@/shared/components/core/SmartSelect";
import { useRemoteSelect } from "@/shared/hooks/useRemoteSelect";

export const FridgeItemSelect: React.FC<SelectProps<FridgeItem, FridgeItemQuery>> = ({
  value,
  defaultData,
  query,
  onChange,
  onChangeData,
  onFocus,
  ...rest
}) => {
  const { list, loading, setKeywordTemp, unlock, handlePopupScroll } = useRemoteSelect<
    FridgeItem,
    FridgeItemQuery
  >({
    defaultData,
    queryHook: useFridgeItemStore,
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

  const columns: DropdownColumn<FridgeItem>[] = [
    { label: "Tên nguyên liệu", dataIndex: "name", className: "w-64" },
    { label: "Mã NL", dataIndex: "code", className: "w-20" },
  ];

  return (
    <SmartSelect<FridgeItem>
      dataSource={list}
      columns={columns}
      value={value}
      onChange={handleChange}
      onPopupScroll={handlePopupScroll}
      placeholder="Chọn nguyên liệu"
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
