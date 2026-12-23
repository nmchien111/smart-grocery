import { MultipleSelectProps } from "@/shared/interfaces/common";
import { FridgeItem, FridgeItemQuery } from "../fridgeItem.model";
import { useFridgeItemStore } from "../fridgeItem.store";
import { DropdownColumn } from "@/shared/components/core/CustomSelectLayout";
import { useRemoteSelect } from "@/shared/hooks/useRemoteSelect";
import { SmartMultipleSelect } from "@/shared/components/core/SmartMultipleSelect";

export const FridgeItemMultipleSelect: React.FC<
  MultipleSelectProps<FridgeItem, FridgeItemQuery>
> = ({ value, defaultData, query, onChange, onChangeData, onFocus, ...rest }) => {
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

  const handleChange = (ids: string[]) => {
    onChange?.(ids);
    const selectedData = list.filter((item) => ids.includes(item.id));
    onChangeData?.(selectedData);
  };

  const columns: DropdownColumn<FridgeItem>[] = [
    { label: "Tên nguyên liệu", dataIndex: "name", className: "w-64" },
    { label: "Mã NL", dataIndex: "code", className: "w-20" },
  ];

  return (
    <SmartMultipleSelect<FridgeItem>
      dataSource={list}
      columns={columns}
      value={value}
      onChange={handleChange}
      onPopupScroll={handlePopupScroll}
      placeholder="Chọn khách hàng"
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
