import { useMemo, useState } from "react";
import { TreeSelect } from "antd";
import { SelectProps } from "@/shared/interfaces/common";
import { Role, RoleQuery } from "../role.model";
import { useRoleStore } from "../role.store";
import { RoleTypeEnum } from "@/shared/constants/enum";
import { ChevronDownIcon } from "@heroicons/react/24/outline";
import { CLASSNAME } from "@/shared/constants/ui";
import { useRemoteSelect } from "@/shared/hooks/useRemoteSelect";

export const RoleTreeSelect: React.FC<SelectProps<Role, RoleQuery>> = ({
  value,
  defaultData,
  query,
  onChange,
  onChangeData,
  onFocus,
  ...rest
}) => {
  const [expandedKeys, setExpandedKeys] = useState<string[]>([
    RoleTypeEnum.SYSTEM,
    RoleTypeEnum.STORE,
  ]);

  const { list, loading, unlock } = useRemoteSelect<Role, RoleQuery>({
    defaultData,
    queryHook: useRoleStore,
    buildParams: ({ keyword, page, isLocked }) => ({
      ...(query || {}),
      keyword,
      page,
      size: 999999,
      isLocked,
    }),
  });

  const treeData = useMemo(() => {
    const systemRoles = list.filter((r) => r.type === RoleTypeEnum.SYSTEM);
    const storeRoles = list.filter((r) => r.type === RoleTypeEnum.STORE);

    const renderGroupTitle = (label: string, key: string) => (
      <div
        onClick={(e) => {
          e.stopPropagation();
          toggleGroup(key);
        }}
        className="flex items-center gap-2 font-semibold cursor-pointer hover:text-indigo-600"
      >
        {label}
      </div>
    );

    return [
      {
        title: renderGroupTitle("Vai trò hệ thống", "system"),
        key: "system",
        value: "system",
        selectable: false,
        children: systemRoles.map((r) => ({
          title: r.name,
          value: r.id,
          key: r.id,
          data: r,
        })),
      },
      {
        title: renderGroupTitle("Vai trò cửa hàng", "store"),
        key: "store",
        value: "store",
        selectable: false,
        children: storeRoles.map((r) => ({
          title: r.name,
          value: r.id,
          key: r.id,
          data: r,
        })),
      },
    ];
  }, [list]);

  // ===== handle change =====
  const handleChange = (val: string, node: any) => {
    if (node?.selectable === false) return;

    onChange?.(val);
    const selectedRole = list.find((r) => r.id === val);
    onChangeData?.(selectedRole);
  };

  const toggleGroup = (key: string) => {
    setExpandedKeys((prev) =>
      prev.includes(key) ? prev.filter((k) => k !== key) : [...prev, key],
    );
  };

  return (
    <TreeSelect<any, any>
      className={`${CLASSNAME.inputHeight} role-tree-select`}
      popupClassName="role-tree-dropdown"
      treeData={treeData}
      value={value ?? undefined}
      loading={loading}
      placeholder="Chọn vai trò"
      treeExpandedKeys={expandedKeys}
      treeDefaultExpandAll={false}
      showSearch
      treeNodeFilterProp="title"
      onChange={handleChange}
      onTreeExpand={(keys) => setExpandedKeys(keys as string[])}
      suffixIcon={<ChevronDownIcon className="h-3.5" />}
      onFocus={(e) => {
        unlock();
        onFocus?.(e);
      }}
      {...rest}
    />
  );
};
