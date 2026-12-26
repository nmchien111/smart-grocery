import React from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { Dropdown, MenuProps } from "antd";
import { sideBarMenuItem } from "@/shared/layout/Private/sidebar/components/MenuItem";
import { privateRoutesName } from "@/shared/constants/routerName";
import { Icon } from "@iconify/react";
import { useGlobalData } from "@/shared/hooks/useGlobalData";
import { useLanguage } from "@/shared/contexts/LanguageContext";
import { checkPermission } from "@/shared/utils/permission.util";

const isActivePath = (currentPath: string, path: string): boolean =>
  path === privateRoutesName.dashboard
    ? currentPath === path
    : currentPath === path || currentPath.startsWith(`${path}/`);

const MobileTabMenu: React.FC = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const { permissions } = useGlobalData();
  const { language } = useLanguage();
  const menuItems = sideBarMenuItem();
  const tabs = [
    { key: privateRoutesName.dashboard, label: language === "en" ? "Home" : "Trang chủ", icon: "solar:home-2-linear", visible: true },
    {
      key: privateRoutesName.inventories.fridgeItem,
      label: language === "en" ? "Fridge" : "Tủ lạnh",
      icon: "solar:fridge-linear",
      visible: checkPermission(permissions, "fridgeItem", "read"),
    },
    {
      key: privateRoutesName.inventories.shoppingList,
      label: language === "en" ? "Shopping" : "Mua sắm",
      icon: "solar:cart-large-2-linear",
      visible: checkPermission(permissions, "shoppingList", "read"),
    },
    {
      key: privateRoutesName.household,
      label: language === "en" ? "Family" : "Gia đình",
      icon: "solar:users-group-rounded-linear",
      visible: true,
    },
  ];
  const flatTabs = tabs.filter((tab) => tab.visible);
  const tabKeys = new Set(tabs.map((tab) => tab.key));

  const otherItems = [
    ...menuItems.filter((item: any) => item && !item.children).map((tab: any) => ({
      key: tab.key,
      label: (tab.label as any)?.props?.children ?? tab.key,
    })),
    ...menuItems.flatMap((item) => (item && "children" in item ? item.children || [] : [])),
    { key: privateRoutesName.setting, label: language === "en" ? "Settings" : "Cài đặt" },
  ].filter((item): item is NonNullable<typeof item> =>
    !!item && "key" in item && item.key != null && !tabKeys.has(String(item.key)),
  );

  const setupMenu: MenuProps = {
    items: otherItems,
    onClick: ({ key }) => navigate(key),
  };

  const isActivePathCategories = () =>
    otherItems.some((child) => isActivePath(location.pathname, String(child.key)));

  const activeTab = flatTabs.findIndex((tab) => isActivePath(location.pathname, tab.key));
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

        {flatTabs.map((tab) => (
          <button
            type="button"
            key={tab.key}
            onClick={() => navigate(tab.key)}
            aria-current={isActivePath(location.pathname, tab.key) ? "page" : undefined}
            className={`flex-1 flex flex-col items-center text-xs z-10 transition-all ease-in-out duration-500 ${
              isActivePath(location.pathname, tab.key) ? "text-white font-normal" : "text-gray-500"
            }`}
          >
            <span className="flex h-[25px] w-[25px] items-center justify-center [&>svg]:h-full [&>svg]:w-full">
              <Icon icon={tab.icon} width={25} height={25} />
            </span>
            <span className="h-[16px] leading-none">
              {tab.label}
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
              <span className="h-[16px] leading-none">{language === "en" ? "More" : "Khác"}</span>
            </button>
          </Dropdown>
        )}
      </div>
    </div>
  );
};

export default MobileTabMenu;
