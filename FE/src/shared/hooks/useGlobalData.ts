import { shallowEqual, useDispatch, useSelector } from "react-redux";
import { RootState } from "@/shared/stores";
import {
  setCollapsed,
  setDrawerOpen,
  setCustomTitle,
  setFilter,
  setHorizontal,
  setThemeMode,
  setTotalUnread,
  setInfo,
  setIsMobile,
  setCurrentHousehold,
} from "@/shared/stores/global.slice";
import { ThemeMode } from "@/shared/interfaces/common";
import { UserInfo } from "../interfaces/auth";
import { Household } from "@/modules/household/household.model";

export const useGlobalData = () => {
  const dispatch = useDispatch();
  const {
    horizontal,
    collapsed,
    drawerOpen,
    format,
    info,
    isMobile,
    permissions,
    totalUnread,
    customTitle,
    themeMode,
    filter,
    currentHousehold,
  } = useSelector((state: RootState) => state.Global, shallowEqual);

  const handleSetIsMobile = (isMobile: boolean) => {
    dispatch(setIsMobile(isMobile));
  };

  const handleSetTotalUnread = (count: number) => {
    dispatch(setTotalUnread(count));
  };

  const handleSetCustomTitle = (title: string | null) => {
    dispatch(setCustomTitle(title));
  };

  const handleSetFilter = (filterData: typeof filter) => {
    dispatch(setFilter(filterData));
  };

  const handleClearFilter = () => {
    dispatch(setFilter({}));
  };

  const handleSetInfo = (data?: UserInfo | null) => {
    dispatch(setInfo(data));
  };

  const handleSetCurrentHousehold = (household: Household | null) => {
    dispatch(setCurrentHousehold(household));
  };

  const handleSetHorizontal = (isHorizontal: boolean) => {
    dispatch(setHorizontal(isHorizontal));
  };

  const handleSetCollapsed = (isCollapsed: boolean) => {
    dispatch(setCollapsed(isCollapsed));
  };

  const handleSetDrawerOpen = (isOpen: boolean) => {
    dispatch(setDrawerOpen(isOpen));
  };

  const handleSetThemeMode = (mode: ThemeMode) => {
    dispatch(setThemeMode(mode));
  };

  return {
    horizontal,
    collapsed,
    drawerOpen,
    format,
    info,
    isMobile,
    permissions,
    totalUnreadNotifications: totalUnread,
    customTitle,
    themeMode,
    filter,
    currentHousehold,
    handleSetIsMobile,
    handleSetTotalUnread,
    handleSetCustomTitle,
    handleSetFilter,
    handleClearFilter,
    handleSetInfo,
    handleSetCurrentHousehold,
    handleSetHorizontal,
    handleSetCollapsed,
    handleSetThemeMode,
    handleSetDrawerOpen,
  };
};
