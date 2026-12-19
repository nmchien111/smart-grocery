import React from "react";
import { sideBarMenuItem } from "./sidebar/components/MenuItem";
import Sidebar from "./sidebar/Sidebar";
import DrawerMenu from "./drawer/drawer";
import AppHeader from "./header";
import { Layout } from "antd";
import { useDispatch } from "react-redux";

const { Content } = Layout;

type PrivateLayoutProps = {
  children: React.ReactNode;
};

const PrivateLayout: React.FC<PrivateLayoutProps> = ({ children }) => {
  const dispatch = useDispatch();

  return (
    <Layout className={`h-screen w-screen flex overflow-hidden`}>
      <Sidebar items={sideBarMenuItem()} />
      <DrawerMenu items={sideBarMenuItem()} />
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
