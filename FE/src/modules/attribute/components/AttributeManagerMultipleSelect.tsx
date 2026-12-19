import { AttributeTypeEnum, attributeTypeMap, SortOrderEnum } from "@/shared/constants/enum";
import { MultipleSelectProps } from "@/shared/interfaces/common";
import React, { useEffect, useState } from "react";
import { Attribute } from "../attribute.model";
import { useAttributeStore } from "../attribute.store";
import MultipleManagerSelect from "@/shared/components/multiple_manager_selects/MultipleManagerSelect";

interface AttributeManagerMultipleSelectProps extends MultipleSelectProps<Attribute> {
  type: AttributeTypeEnum;
}

export const AttributeManagerMultipleSelect: React.FC<AttributeManagerMultipleSelectProps> = ({
  value,
  type,
  defaultData,
  placeholder,
  ref,
  disabled,
  suffixIcon,
  prefix,
  hideOptions,
  onChange,
  onChangeData,
  onFocus,
  onBlur,
}) => {
  const [isLocked, setIsLocked] = useState<boolean>(true);
  const [listAttribute, setListAttribute] = useState<Attribute[]>([]);

  const { data, loading, creating, updating, deleting, newItem, create, remove, update } =
    useAttributeStore({
      isLocked,
      type,
      size: 10000,
      sortOrder: SortOrderEnum.ASC,
      sortBy: "createdAt",
    });

  useEffect(() => {
    if (data.length === 0 || data[0].type !== type) return;

    setListAttribute(data);
  }, [data, type]);

  useEffect(() => {
    if (!defaultData) return;

    const exists = defaultData.every((attr) => listAttribute.some((item) => item.id === attr.id));
    if (exists) return;
    const filtered = defaultData.filter(
      (attr) => !listAttribute.some((item) => item.id === attr.id),
    );
    if (filtered.length === 0) return;

    setListAttribute([...filtered, ...listAttribute]);
  }, [defaultData, listAttribute]);

  const handleAdd = create
    ? (data: Attribute) => {
        create({
          ...data,
          type: type,
        });
      }
    : undefined;

  const handleEdit = update
    ? (data: Attribute) => {
        update({
          ...data,
          type: type,
        });
      }
    : undefined;

  const handleDelete = remove
    ? (data: Attribute) => {
        if (!data.id) return;
        remove(data.id);
      }
    : undefined;

  return (
    <div className="flex flex-row">
      <MultipleManagerSelect<Attribute>
        label={`Danh sách ${attributeTypeMap[type]?.toLowerCase()}`}
        options={listAttribute}
        value={value}
        newItem={newItem}
        loading={loading || creating || updating || deleting}
        onAdd={handleAdd}
        onFocus={(e) => {
          setIsLocked(false);
          onFocus?.(e);
        }}
        onBlur={onBlur}
        onDelete={handleDelete}
        onEdit={handleEdit}
        onChange={onChange}
        onChangeData={onChangeData}
        onManage={() => {
          setIsLocked(false);
        }}
        placeholder={
          placeholder !== undefined ? placeholder : `Chọn ${attributeTypeMap[type]?.toLowerCase()}`
        }
        ref={ref}
        type={type}
        disabled={disabled}
        suffixIcon={suffixIcon}
        prefix={prefix}
        hideOptions={hideOptions}
      />
    </div>
  );
};
