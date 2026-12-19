import { MultipleSelectProps } from "@/shared/interfaces/common";
import { ModifierGroup, ModifierGroupQuery } from "../modifierGroup.model";
import { useModifierGroupStore } from "../modifierGroup.store";
import { DropdownColumn } from "@/shared/components/core/CustomSelectLayout";
import { useRemoteSelect } from "@/shared/hooks/useRemoteSelect";
import { SmartMultipleSelect } from "@/shared/components/core/SmartMultipleSelect";
import { useEffect, useState } from "react";

export const ModifierGroupAddMultipleSelect: React.FC<
  MultipleSelectProps<ModifierGroup, ModifierGroupQuery>
> = ({ value, defaultData, query, onChange, onChangeData, onFocus, ...rest }) => {
  const [open, setOpen] = useState<boolean>(false);

  const { errors, creating, create, newItem } = useModifierGroupStore(
    {
      isLocked: true,
    },
    () => setOpen(false),
  );

  const { list, loading, setKeywordTemp, unlock, handlePopupScroll } = useRemoteSelect<
    ModifierGroup,
    ModifierGroupQuery
  >({
    defaultData,
    queryHook: useModifierGroupStore,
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
    onChange?.([newItem.id]);
    onChangeData?.([newItem]);
  }, [newItem]);

  const handleChange = (ids: string[]) => {
    onChange?.(ids);
    const selectedData = list.filter((item) => ids.includes(item.id));
    onChangeData?.(selectedData);
  };

  const columns: DropdownColumn<ModifierGroup>[] = [
    { label: "Nhóm lựa chọn", dataIndex: "name", className: "w-64" },
  ];

  return (
    <SmartMultipleSelect<ModifierGroup>
      dataSource={list}
      columns={columns}
      value={value}
      onChange={handleChange}
      onPopupScroll={handlePopupScroll}
      placeholder="Chọn nhóm"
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
