import React from "react";
import { Layout, MenuProps } from "antd";
import CustomMenu from "./components/Menu";
import { useGlobalData } from "@/shared/hooks/useGlobalData";
import Logo from "@/shared/components/Logo";
import "./Sidebar.css";

const { Sider } = Layout;

type MenuItem = Required<MenuProps>["items"][number];

export type SideBarProps = {
  items: MenuItem[];
  width?: number;
};

const Sidebar: React.FC<SideBarProps> = ({ items, width = 220 }) => {
  const { collapsed } = useGlobalData();

  return (
    <Sider
      theme="light"
      collapsed={collapsed}
      width={width}
      className="
        border-r border-black/5
        shadow-[2px_0_8px_rgba(0,0,0,0.04)]
        dark:border-gray-700/50
        dark:shadow-[2px_0_8px_rgba(0,0,0,0.16)]
        z-20
      "
    >
      <div className="flex flex-col w-full">
        <Logo />
        <CustomMenu items={items} />
      </div>
    </Sider>
  );
};

export default Sidebar;
