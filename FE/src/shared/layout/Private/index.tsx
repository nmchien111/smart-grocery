import React from "react";
import { sideBarMenuItem, useAdminMenuItems } from "./sidebar/components/MenuItem";
import Sidebar from "./sidebar/Sidebar";
import DrawerMenu from "./drawer/drawer";
import AppHeader from "./header";
import { ConfigProvider, Layout } from "antd";
import { useGlobalData } from "@/shared/hooks/useGlobalData";
import { isSystemAdmin } from "@/shared/utils/permission.util";

const { Content } = Layout;

type PrivateLayoutProps = {
  children: React.ReactNode;
};

const PrivateLayout: React.FC<PrivateLayoutProps> = ({ children }) => {
  const { info } = useGlobalData();
  const userItems = sideBarMenuItem();
  const adminItems = useAdminMenuItems();
  const isAdmin = isSystemAdmin(info);
  const items = isAdmin ? adminItems : userItems;

  return (
    <Layout className={`h-screen w-screen flex overflow-hidden ${isAdmin ? "admin-panel" : ""}`}>
      <ConfigProvider theme={isAdmin ? { token: { colorPrimary: "#15803d" } } : undefined}>
        <Sidebar items={items} width={isAdmin ? 240 : undefined} />
        <DrawerMenu items={items} />
      </ConfigProvider>
      <Layout className={`transition-all relative duration-200 h-full flex flex-col flex-grow`}>
        <AppHeader />
        <Content className="h-[calc(100%-56px)] w-full z-10 overflow-y-auto scrollbar-hide">
          {children}
        </Content>
      </Layout>
    </Layout>
  );
};

export default PrivateLayout;
