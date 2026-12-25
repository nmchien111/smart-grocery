import { SelectProps } from "@/shared/interfaces/common";
import { ShoppingList, ShoppingListQuery } from "../shoppingList.model";
import { useShoppingListStore } from "../shoppingList.store";
import { DropdownColumn } from "@/shared/components/core/CustomSelectLayout";
import { SmartSelect } from "@/shared/components/core/SmartSelect";
import { useRemoteSelect } from "@/shared/hooks/useRemoteSelect";

export const ShoppingListSelect: React.FC<SelectProps<ShoppingList, ShoppingListQuery>> = ({
  value,
  defaultData,
  query,
  onChange,
  onChangeData,
  onFocus,
  ...rest
}) => {
  const { list, loading, setKeywordTemp, unlock, handlePopupScroll } = useRemoteSelect<
    ShoppingList,
    ShoppingListQuery
  >({
    defaultData,
    queryHook: useShoppingListStore,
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

  const columns: DropdownColumn<ShoppingList>[] = [
    { label: "Tên nguyên liệu", dataIndex: "name", className: "w-64" },
    { label: "Mã NL", dataIndex: "code", className: "w-20" },
  ];

  return (
    <SmartSelect<ShoppingList>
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
