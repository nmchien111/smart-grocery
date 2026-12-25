/* eslint-disable react-hooks/exhaustive-deps */
import React from "react";
import { Layout, Button, theme, Switch } from "antd";
import { MenuOutlined } from "@ant-design/icons";
import { useDispatch } from "react-redux";
import { setDrawerOpen } from "@/shared/stores/global.slice";
import { useGlobalData } from "@/shared/hooks/useGlobalData";
import { CustomTitle } from "@/shared/components/display/CustomTitle";
import ThemeToggle from "./components/ThemeToggle";
import { LanguageToggle } from "@/shared/components/LanguageToggle";
import UserBar from "./components/UserBar";
import Notification from "./components/Notification";

const { Header } = Layout;

const AppHeader: React.FC = () => {
  const dispatch = useDispatch();
  const {
    token: { colorBgContainer },
  } = theme.useToken();

  const { drawerOpen } = useGlobalData();

  return (
    <Header
      className="flex items-center justify-between px-4 border-b border-slate-200 dark:border-slate-700"
      style={{ height: 56, background: colorBgContainer }}
    >
      <div className="flex items-center h-full">
        <Button
          icon={<MenuOutlined />}
          onClick={() => dispatch(setDrawerOpen(!drawerOpen))}
          className="mr-4 hidden md:flex lg:hidden"
        />
        <CustomTitle />
      </div>
      <div className="flex items-center h-full gap-4">
        <LanguageToggle />
        <ThemeToggle />
        <Notification />
        <UserBar />
      </div>
    </Header>
  );
};

export default AppHeader;
