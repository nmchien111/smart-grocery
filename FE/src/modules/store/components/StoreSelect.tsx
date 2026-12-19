import { SelectProps } from "@/shared/interfaces/common";
import { Store, StoreQuery } from "../store.model";
import { useStoreStore } from "../store.store";
import { DropdownColumn } from "@/shared/components/core/CustomSelectLayout";
import { SmartSelect } from "@/shared/components/core/SmartSelect";
import { useRemoteSelect } from "@/shared/hooks/useRemoteSelect";

const StoreSelect: React.FC<SelectProps<Store, StoreQuery>> = ({
  value,
  defaultData,
  query,
  onChange,
  onChangeData,
  onFocus,
  ...rest
}) => {
  const { list, loading, setKeywordTemp, unlock, handlePopupScroll } = useRemoteSelect<
    Store,
    StoreQuery
  >({
    defaultData,
    queryHook: useStoreStore,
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

  const columns: DropdownColumn<Store>[] = [
    { label: "Tên cửa hàng", dataIndex: "name", className: "w-64" },
    { label: "Mã CH", dataIndex: "code", className: "w-20" },
  ];

  return (
    <SmartSelect<Store>
      dataSource={list}
      columns={columns}
      value={value}
      onChange={handleChange}
      onPopupScroll={handlePopupScroll}
      placeholder="Chọn cửa hàng"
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

export default StoreSelect;
