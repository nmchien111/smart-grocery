import { SelectProps } from "@/shared/interfaces/common";
import { useEffect, useState } from "react";
import { Store, StoreQuery } from "../store.model";
import { DropdownColumn } from "@/shared/components/core/CustomSelectLayout";
import AddSelect from "@/shared/components/add_select/AddSelect";
import { useRemoteSelect } from "@/shared/hooks/useRemoteSelect";
import { useStoreStore } from "../store.store";
import { AddUpdateStoreModal } from "./AddUpdateModal";

export const StoreAddSelect: React.FC<SelectProps<Store>> = ({
  value,
  defaultData,
  query,
  onChange,
  onChangeData,
  onFocus,
  ...rest
}) => {
  const [open, setOpen] = useState<boolean>(false);

  const { errors, creating, create, newItem } = useStoreStore(
    {
      isLocked: true,
    },
    () => setOpen(false),
  );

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

  useEffect(() => {
    if (!newItem || !open) return;
    onChange?.(newItem?.id);
    onChangeData?.(newItem);
  }, [newItem]);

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
    <AddSelect<Store>
      placeholder="Chọn cửa hàng"
      showAddButton={!!create}
      loading={loading}
      options={list}
      columns={columns}
      value={value}
      onChange={handleChange}
      onPopupScroll={handlePopupScroll}
      onSearch={setKeywordTemp}
      onFocus={(e) => {
        unlock();
        onFocus?.(e);
      }}
      modal={
        <AddUpdateStoreModal
          open={open}
          errors={errors}
          onClose={() => setOpen(false)}
          loading={creating}
          onAdd={create}
        />
      }
      onOpen={() => {
        setOpen(true);
      }}
      {...rest}
    />
  );
};
