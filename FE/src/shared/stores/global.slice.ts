import { createSlice, PayloadAction } from "@reduxjs/toolkit";
import { FormatData } from "@/shared/interfaces/format";
import { PermissionStructure } from "@/shared/constants/permission";
import { Filter, ThemeMode } from "@/shared/interfaces/common";
import { UserInfo } from "../interfaces/auth";
import { Household } from "@/modules/household/household.model";

export interface GlobalState {
  horizontal: boolean;
  collapsed: boolean;
  isMobile: boolean;
  drawerOpen: boolean;
  info: UserInfo | null;
  format: FormatData | null;
  permissions: PermissionStructure | null;
  totalUnread: number;
  customTitle: string | null;
  themeMode: ThemeMode;
  filter: Filter;
  currentHousehold: Household | null;
}

const getDefaultTheme = (): ThemeMode => {
  const saved = localStorage.getItem("themeMode") as ThemeMode | null;
  if (saved) return saved;

  return window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
};

const initialState: GlobalState = {
  horizontal: false,
  collapsed: false,
  isMobile:
    typeof navigator !== "undefined" ? /Mobi|Android|iPhone/i.test(navigator.userAgent) : false,
  drawerOpen: false,
  info: null,
  format: null,
  permissions: null,
  totalUnread: 0,
  customTitle: null,
  themeMode: getDefaultTheme(),
  filter: {},
  currentHousehold: null,
};

const clientSlice = createSlice({
  name: "client",
  initialState,
  reducers: {
    setHorizontal: (state, action: PayloadAction<boolean>) => {
      state.horizontal = action.payload;
      localStorage.setItem("layout", action.payload ? "horizontal" : "vertical");
    },
    setCollapsed: (state, action: PayloadAction<boolean>) => {
      state.collapsed = action.payload;
    },
    setIsMobile: (state, action: PayloadAction<boolean>) => {
      state.isMobile = action.payload;
    },
    setDrawerOpen: (state, action: PayloadAction<boolean>) => {
      state.drawerOpen = action.payload;
    },
    setInfo: (state, action: PayloadAction<UserInfo | null | undefined>) => {
      state.info = action.payload || null;
      state.permissions = action.payload?.permissions || null;
      state.currentHousehold =
        (action.payload as { household?: Household | null } | null)?.household ?? null;
    },
    updatePersonalInfo: (state, action: PayloadAction<Pick<UserInfo, "id" | "name" | "email" | "phone" | "dob" | "gender">>) => {
      if (state.info?.id === action.payload.id) {
        state.info.name = action.payload.name;
        state.info.email = action.payload.email;
        state.info.phone = action.payload.phone;
        state.info.dob = action.payload.dob;
        state.info.gender = action.payload.gender;
      }
    },
    setCurrentHousehold: (state, action: PayloadAction<Household | null>) => {
      state.currentHousehold = action.payload;
    },
    setFormat: (state, action: PayloadAction<FormatData>) => {
      state.format = action.payload;
    },
    setPermissions: (state, action: PayloadAction<PermissionStructure | null>) => {
      state.permissions = action.payload;
    },
    setTotalUnread: (state, action: PayloadAction<number>) => {
      state.totalUnread = action.payload;
    },
    setCustomTitle: (state, action: PayloadAction<string | null>) => {
      state.customTitle = action.payload;
    },
    setThemeMode: (state, action: PayloadAction<ThemeMode>) => {
      state.themeMode = action.payload;
      localStorage.setItem("themeMode", action.payload);
    },
    setFilter: (state, action: PayloadAction<Filter>) => {
      state.filter = action.payload;
    },
  },
});

export const {
  setHorizontal,
  setCollapsed,
  setIsMobile,
  setDrawerOpen,
  setInfo,
  updatePersonalInfo,
  setCurrentHousehold,
  setFormat,
  setPermissions,
  setTotalUnread,
  setCustomTitle,
  setThemeMode,
  setFilter,
} = clientSlice.actions;

export default clientSlice.reducer;
