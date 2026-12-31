import { useEffect, useState } from "react";
import { Role } from "./role.model";
import { Card, Drawer } from "antd";
import { RoleList, RolePermission } from "./components";
import { useRoleStore } from "./role.store";
import { SortOrderEnum } from "@/shared/constants/enum";

export const RolePage: React.FC = () => {
  const [selectedRow, setSelectedRow] = useState<Role | null>(null);
  const [drawerOpen, setDrawerOpen] = useState<boolean>(false);

  const { loading, data, creating, updating, deleting, create, update, remove } = useRoleStore({
    sortOrder: SortOrderEnum.ASC,
    sortBy: "createdAt",
    page: 1,
    size: 999,
  });

  useEffect(() => {
    if (data.length === 0) return;
    const newRow = data.find((item) => item.id === selectedRow?.id);

    if (newRow) return;

    setSelectedRow(data[0]);
  }, [data, selectedRow]);

  const renderRoleList = (onSelect: (role: Role) => void) => (
    <RoleList
      dataSource={data}
      loading={loading || creating || updating || deleting}
      selectedRow={selectedRow}
      setSelectedRow={onSelect}
      onAdd={create}
      onEdit={update}
      onDelete={remove}
    />
  );

  return (
    <div className="flex h-full w-full gap-3 p-3">
      <Card className="hidden w-80 shrink-0 lg:block" classNames={{ body: "!p-3 h-full" }}>
        {renderRoleList(setSelectedRow)}
      </Card>

      <Drawer
        placement="left"
        width="min(360px, 92vw)"
        open={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        styles={{ body: { padding: 12 } }}
      >
        {renderRoleList((role) => {
          setSelectedRow(role);
          setDrawerOpen(false);
        })}
      </Drawer>

      <Card className="min-w-0 flex-1 flex flex-col" classNames={{ body: "!p-3 h-full min-h-0" }}>
        <RolePermission
          loading={loading || creating || updating || deleting}
          selectedRow={selectedRow}
          onUpdateRolePermission={update}
          onToggleDrawer={() => setDrawerOpen(true)}
        />
      </Card>
    </div>
  );
};
