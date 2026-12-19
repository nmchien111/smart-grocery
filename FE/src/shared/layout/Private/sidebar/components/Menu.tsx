/* eslint-disable react-hooks/exhaustive-deps */
import React, { useEffect, useState } from "react";
import { Menu, MenuProps } from "antd";
import { useGlobalData } from "@/shared/hooks/useGlobalData";
import { privateRoutesName } from "@/shared/constants/routerName";
import { extractPathsFromRouteObject, isActivePath } from "./MenuItem";

type MenuItem = Required<MenuProps>["items"][number];

export type CustomeMenuProps = {
  items: MenuItem[];
};

const CustomMenu: React.FC<CustomeMenuProps> = ({ items }) => {
  const [selectedKeys, setSelectedKeys] = useState("/");
  const [openKeys, setOpenKeys] = useState<string[]>([]);
  const { handleSetCustomTitle } = useGlobalData();
  const {
    categories: { area },
  } = privateRoutesName;

  useEffect(() => {
    const currentPath = window.location.pathname;
    handleSetCustomTitle(null);

    if (isActivePath(extractPathsFromRouteObject(area))) {
      setSelectedKeys(area.page);
      return;
    }

    setSelectedKeys(currentPath);
  }, [location.pathname]);

  const handleOpenChange = (keys: string[]) => {
    setOpenKeys(keys);
  };

  return (
    <Menu
      theme="light"
      className="!border-r-0 px-2"
      items={items}
      selectedKeys={[selectedKeys]}
      openKeys={openKeys}
      onOpenChange={handleOpenChange}
      mode="inline"
    />
  );
};

export default CustomMenu;
