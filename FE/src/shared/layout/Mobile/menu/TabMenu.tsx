import React from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { Dropdown, MenuProps } from "antd";
import { sideBarMenuItem } from "@/shared/layout/Private/sidebar/components/MenuItem";
import { privateRoutesName } from "@/shared/constants/routerName";
import { Icon } from "@iconify/react";

const isActivePath = (paths: string | string[]): boolean => {
  const currentPath = window.location.pathname;
  // console.log({ currentPath, paths });
  if (paths === privateRoutesName.dashboard) {
    return currentPath === privateRoutesName.dashboard;
  }

  // Nếu paths là mảng, kiểm tra tất cả các đường link trong mảng
  if (Array.isArray(paths)) {
    if (paths.includes(privateRoutesName.dashboard)) {
      return paths.includes(currentPath);
    }
    return paths.some((path) => currentPath.includes(path));
  }

  // Nếu paths chỉ là một chuỗi, kiểm tra trực tiếp
  return currentPath.includes(paths);
};

const MobileTabMenu: React.FC = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const menuItems = sideBarMenuItem();
  // Tách tab phẳng
  const allFlatTabs = menuItems.filter((item: any) => !item.children);
  const flatTabs = allFlatTabs.slice(0, 4); // chỉ lấy 4 tab
  const overflowTabs = allFlatTabs.slice(4); // phần dư

  // Gộp các nhóm và tab dư vào "Khác"
  const otherItems = [
    ...overflowTabs.map((tab: any) => ({
      key: tab.key,
      label: (tab.label as any)?.props?.children ?? tab.key,
    })),
    ...menuItems.flatMap((item) => (item && "children" in item ? item.children || [] : [])),
    { key: privateRoutesName.setting, label: "Cài đặt" },
    { key: privateRoutesName.household, label: "Hộ gia đình" },
  ].filter(Boolean);

  const setupMenu: MenuProps = {
    items: otherItems,
    onClick: ({ key }) => navigate(key),
  };

  const isActivePathCategories = () =>
    otherItems.some((child: any) => location.pathname.startsWith(child.key.toString()));

  const activeTab = flatTabs.findIndex((tab: any) => isActivePath(tab.key));
  const activeIndex =
    activeTab !== -1 ? activeTab : isActivePathCategories() ? flatTabs.length : -1;
  const tabCount = flatTabs.length + (otherItems.length > 0 ? 1 : 0);

  return (
    <div className="z-50 shrink-0 bg-panel border-t border-gray-200 shadow-md md:hidden">
      <div className="flex justify-around pt-2 pb-4 relative">
        {activeIndex >= 0 && tabCount > 0 && (
          <div
            className="bg-gradient-to-r from-primary to-primary/85
            absolute rounded-lg transition-all ease-in-out duration-500 h-11 top-1 z-0"
            style={{
              left: `calc(${(activeIndex * 100) / tabCount}% + 2px)`,
              width: `calc(${100 / tabCount}% - 4px)`,
            }}
          />
        )}

        {flatTabs.map((tab: any) => (
          <button
            type="button"
            key={tab.key}
            onClick={() => navigate(tab.key.toString())}
            aria-current={isActivePath(tab.key) ? "page" : undefined}
            className={`flex-1 flex flex-col items-center text-xs z-10 transition-all ease-in-out duration-500 ${
              isActivePath(tab.key) ? "text-white font-normal" : "text-gray-500"
            }`}
          >
            <span className="flex h-[25px] w-[25px] items-center justify-center [&>svg]:h-full [&>svg]:w-full">
              {tab.icon}
            </span>
            <span className="h-[16px] leading-none">
              {(tab.label as any)?.props?.children ?? tab.key}
            </span>
          </button>
        ))}

        {otherItems.length > 0 && (
          <Dropdown menu={setupMenu} placement="topRight" trigger={["click"]}>
            <button
              type="button"
              className={`flex-1 flex flex-col items-center text-xs z-10 ${
                isActivePathCategories() ? "text-white font-normal" : "text-gray-500"
              } cursor-pointer`}
            >
              <Icon icon="bx:category" height="25" />
              <span className="h-[16px] leading-none">Khác</span>
            </button>
          </Dropdown>
        )}
      </div>
    </div>
  );
};

export default MobileTabMenu;
