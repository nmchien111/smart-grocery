import React, { useEffect, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { App, Button, Drawer, Menu, MenuProps } from "antd";
import { sideBarMenuItem } from "@/shared/layout/Private/sidebar/components/MenuItem";
import { privateRoutesName, publicRoutesName } from "@/shared/constants/routerName";
import { Icon } from "@iconify/react";
import { ArrowLeftStartOnRectangleIcon } from "@heroicons/react/24/outline";
import { useGlobalData } from "@/shared/hooks/useGlobalData";
import { useAuth } from "@/shared/hooks/useAuth";
import { useLanguage } from "@/shared/contexts/LanguageContext";
import UserImage from "@/shared/components/image/UserImage";
import { getMainImage } from "@/shared/utils/file.util";

const isActivePath = (currentPath: string, path: string): boolean =>
  path === privateRoutesName.dashboard
    ? currentPath === path
    : currentPath === path || currentPath.startsWith(`${path}/`);

const MobileTabMenu: React.FC = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const [moreOpen, setMoreOpen] = useState(false);
  const { modal } = App.useApp();
  const { logout, logoutLoading } = useAuth();
  const { info } = useGlobalData();
  const { t } = useLanguage();
  const menuItems = sideBarMenuItem();
  // Các trang này được mở từ lưới nút trong tab Gia đình
  const familyPaths: string[] = [
    privateRoutesName.household,
    privateRoutesName.inventories.fridgeItem,
    privateRoutesName.inventories.inventoryTransaction,
    privateRoutesName.inventories.shoppingList,
    privateRoutesName.inventories.mealPlan,
    privateRoutesName.inventories.recipe,
  ];
  const isFamilyActive = familyPaths.some((path) => isActivePath(location.pathname, path));

  useEffect(() => {
    setMoreOpen(false);
  }, [location.pathname]);

  // Người dùng và Phân quyền chỉ hiện với tài khoản có quyền quản trị
  const hiddenPaths: string[] = [
    privateRoutesName.dashboard,
    privateRoutesName.inventories.ingredient,
    ...familyPaths,
  ];
  const otherItems = [
    { key: privateRoutesName.profile, label: t("nav.profile") },
    ...menuItems.filter((item: any) => item && !item.children).map((tab: any) => ({
      key: tab.key,
      label: (tab.label as any)?.props?.children ?? tab.key,
    })),
    ...menuItems.flatMap((item) => (item && "children" in item ? item.children || [] : [])),
    { key: privateRoutesName.setting, label: t("settings.appearance") },
  ].filter((item): item is NonNullable<typeof item> =>
    !!item && "key" in item && item.key != null && !hiddenPaths.includes(String(item.key)),
  );

  const menuIcons: Record<string, string> = {
    [privateRoutesName.categories.user]: "solar:users-group-rounded-linear",
    [privateRoutesName.categories.permission]: "solar:shield-user-linear",
    [privateRoutesName.setting]: "solar:palette-linear",
  };
  const menuRows: MenuProps["items"] = otherItems
    .filter((item) => item.key !== privateRoutesName.profile && "label" in item)
    .map((item) => ({
      ...item,
      icon: <Icon icon={menuIcons[String(item.key)] || "solar:widget-2-linear"} />,
      label: (
        <span className="flex min-w-0 items-center justify-between gap-3">
          <span className="min-w-0 truncate">{"label" in item && item.label}</span>
          <Icon icon="solar:alt-arrow-right-linear" className="shrink-0 text-secondary" aria-hidden="true" />
        </span>
      ),
    }));

  const setupMenu: MenuProps = {
    items: menuRows,
    onClick: ({ key, domEvent }) => {
      setMoreOpen(false);
      if (!(domEvent.target instanceof Element && domEvent.target.closest("a"))) {
        navigate(key);
      }
    },
  };

  const isSettingsActive = otherItems.some((child) => isActivePath(location.pathname, String(child.key)));
  const linkTabs = [
    {
      path: privateRoutesName.dashboard,
      label: t("nav.personal"),
      icon: "solar:user-linear",
      active: isActivePath(location.pathname, privateRoutesName.dashboard),
    },
    {
      path: privateRoutesName.household,
      label: t("nav.family"),
      icon: "solar:users-group-rounded-linear",
      active: isFamilyActive,
    },
    {
      path: privateRoutesName.inventories.report,
      label: t("nav.report"),
      icon: "solar:chart-2-linear",
      active: isActivePath(location.pathname, privateRoutesName.inventories.report),
    },
  ];
  const linkIndex = linkTabs.findIndex((tab) => tab.active);
  const activeIndex = linkIndex >= 0 ? linkIndex : isSettingsActive ? linkTabs.length : -1;
  const tabCount = linkTabs.length + 1;

  return (
    <div className="z-50 shrink-0 bg-panel border-t border-gray-200 shadow-md md:hidden">
      <div className="flex justify-around pt-2 pb-4 relative">
        {activeIndex >= 0 && (
          <div
            className="bg-gradient-to-r from-primary to-primary/85
            absolute rounded-lg transition-all ease-in-out duration-500 h-11 top-1 z-0"
            style={{
              left: `calc(${(activeIndex * 100) / tabCount}% + 2px)`,
              width: `calc(${100 / tabCount}% - 4px)`,
            }}
          />
        )}

        {linkTabs.map((tab) => (
          <button
            key={tab.path}
            type="button"
            onClick={() => navigate(tab.path)}
            aria-current={tab.active ? "page" : undefined}
            className={`flex-1 flex flex-col items-center text-xs z-10 transition-all ease-in-out duration-500 cursor-pointer ${
              tab.active ? "text-white font-normal" : "text-gray-500"
            }`}
          >
            <span className="flex h-[25px] w-[25px] items-center justify-center">
              <Icon icon={tab.icon} width={25} height={25} />
            </span>
            <span className="h-[16px] leading-none">{tab.label}</span>
          </button>
        ))}

        <button
          type="button"
          onClick={() => setMoreOpen(true)}
          aria-expanded={moreOpen}
          aria-controls="mobile-more-menu"
          aria-current={isSettingsActive ? "page" : undefined}
          className={`flex-1 flex flex-col items-center text-xs z-10 ${
            isSettingsActive ? "text-white font-normal" : "text-gray-500"
          } cursor-pointer`}
        >
          <span className="flex h-[25px] w-[25px] items-center justify-center">
            <Icon icon="solar:settings-linear" width={25} height={25} />
          </span>
          <span className="h-[16px] leading-none">{t("nav.settings")}</span>
        </button>
      </div>
      <Drawer
        title={<span className="block text-center">{t("nav.settings")}</span>}
        placement="left"
        open={moreOpen}
        onClose={() => setMoreOpen(false)}
        width="min(360px, 92vw)"
        styles={{ body: { padding: 0 } }}
      >
        <div id="mobile-more-menu" className="px-5 pb-6">
          <div className="flex items-center gap-4 border-b border-[color:var(--color-border)] py-6">
            <UserImage
              image={getMainImage(info?.avatar)}
              name={info?.name?.trim() || undefined}
              size={76}
              isHiddenPreview
            />
            <div className="min-w-0 flex-1">
              <div className="truncate font-semibold text-[color:var(--text-primary)]">
                {info?.name || t("nav.account")}
              </div>
              {(info?.email || info?.username) && (
                <div className="mt-1 truncate text-sm text-secondary">{info.email || info.username}</div>
              )}
              <Button
                type="primary"
                className="mt-3"
                aria-current={isActivePath(location.pathname, privateRoutesName.profile) ? "page" : undefined}
                onClick={() => {
                  setMoreOpen(false);
                  navigate(privateRoutesName.profile);
                }}
              >
                {t("nav.editProfile")}
              </Button>
            </div>
          </div>
          <Menu
            {...setupMenu}
            mode="inline"
            className="!border-0 !bg-transparent !py-3 [&_.ant-menu-item]:!mx-0 [&_.ant-menu-item]:!h-12 [&_.ant-menu-item]:!w-full [&_.ant-menu-item]:!px-3 [&_.ant-menu-item]:!leading-[48px] [&_.ant-menu-item-icon]:!text-xl"
            selectedKeys={otherItems
              .filter((item) => isActivePath(location.pathname, String(item.key)))
              .map((item) => String(item.key))}
          />
          <Button
            danger
            block
            icon={<ArrowLeftStartOnRectangleIcon className="h-5 w-5" />}
            loading={logoutLoading}
            onClick={() => modal.confirm({
              title: t("nav.logout"),
              content: t("nav.logoutConfirm"),
              okText: t("common.confirm"),
              cancelText: t("common.cancel"),
              onOk: () => logout(undefined, {
                onSuccess: () => {
                  setMoreOpen(false);
                  navigate(publicRoutesName.login, { replace: true });
                },
              }),
            })}
          >
            {t("nav.logout")}
          </Button>
        </div>
      </Drawer>
    </div>
  );
};

export default MobileTabMenu;
