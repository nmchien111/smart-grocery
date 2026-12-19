import React, { useEffect, useState } from "react";
import { Attribute } from "../attribute.model";
import { AttributeTypeEnum, attributeTypeMap, SortOrderEnum } from "@/shared/constants/enum";
import { SelectProps } from "@/shared/interfaces/common";
import { useAttributeStore } from "../attribute.store";
import ManagerSelect from "@/shared/components/manager_select/ManagerSelect";

interface AttributeManagerSelectProps extends SelectProps<Attribute> {
  type: AttributeTypeEnum;
  noBorder?: boolean;
}

export const AttributeManagerSelect: React.FC<AttributeManagerSelectProps> = ({
  value,
  type,
  defaultData,
  placeholder,
  ref,
  className,
  disabled,
  onChange,
  onChangeData,
  onFocus,
  onBlur,
  ...rest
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
    if (!defaultData?.id) return;

    const exists = listAttribute.some((item) => item.id === defaultData.id);
    if (exists) return;

    setListAttribute([defaultData, ...listAttribute]);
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
    <div className={`flex flex-row ${className}`}>
      <ManagerSelect<Attribute>
        label={`Danh sách ${attributeTypeMap[type]?.toLowerCase()}`}
        options={listAttribute}
        value={value}
        loading={loading || creating || updating || deleting}
        newItem={newItem}
        onAdd={handleAdd}
        onEdit={handleEdit}
        onDelete={handleDelete}
        onFocus={(e) => {
          setIsLocked(false);
          onFocus?.(e);
        }}
        onBlur={onBlur}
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
        {...rest}
      />
    </div>
  );
};
