import React from "react";
import { Layout, Button } from "antd";
import CustomTitle from "./components/Title";
import { ChevronLeftIcon } from "@heroicons/react/24/outline";
import UserBar from "./components/UserBar";
import { useNavigate } from "react-router-dom";
import { SideBarMenuItems } from "@/shared/layout/Private/sidebar/components/MenuItem";
import { privateRoutesName } from "@/shared/constants/routerName";
import { useGlobalData } from "@/shared/hooks/useGlobalData";

const { Header } = Layout;

const isMainRoute = (path: string): boolean => {
  const menuItems = SideBarMenuItems();

  // Các trang gốc của thanh tab không có nút quay lại
  if (
    path === privateRoutesName.dashboard ||
    path === privateRoutesName.household ||
    path === privateRoutesName.inventories.report
  )
    return true;
  // Trang con của tab Gia đình
  if (path === privateRoutesName.inventories.fridgeItem) return false;

  const collectKeys = (items: any[]): string[] => {
    let keys: string[] = [];
    items.forEach((item) => {
      if (item?.key) keys.push(item.key);
      if (item?.children) keys = keys.concat(collectKeys(item.children));
    });
    return keys;
  };

  const allKeys = collectKeys(menuItems);

  return allKeys.includes(path);
};

const AppHeader: React.FC = () => {
  const navigate = useNavigate();
  const { info } = useGlobalData();

  const showBackButton = !isMainRoute(location.pathname);
  const isPersonal = location.pathname === privateRoutesName.dashboard;
  const firstName = info?.name?.trim().split(/\s+/).pop();

  return (
    <Header
      className="
      bg-panel m-0 h-12 shrink-0 md:my-3 md:h-16 flex flex-row justify-between items-center
      p-3 md:p-0 border-b select-none"
    >
      {isPersonal ? (
        <h1 className="m-0 min-w-0 flex-1 truncate pl-1 text-xl font-semibold">
          {firstName ? `Xin chào, ${firstName}` : "Xin chào"}
        </h1>
      ) : (
        <>
          <div className="h-8 w-8">
            <Button
              onClick={() => navigate(-1)}
              className={`
                items-center justify-center p-0
                h-8 w-8 rounded-full border-[#F2F2F5] ${showBackButton ? "flex" : "hidden"}
              `}
            >
              <ChevronLeftIcon className="h-3" />
            </Button>
          </div>
          <CustomTitle />
        </>
      )}
      <div className="h-8 w-8">
        <div className={`${showBackButton ? "hidden" : "w-8 h-8"}`}>
          <UserBar />
        </div>
      </div>
    </Header>
  );
};

export default AppHeader;
