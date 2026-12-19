import axios from "axios";
import { apiGetIpAddress, BASE_URL } from "@/shared/constants/apiEndpoint.ts";
import { TAG_COLORS } from "@/shared/constants/ui.ts";
import { publicRoutesName } from "@/shared/constants/routerName.ts";
import { Address } from "@/shared/interfaces/common.ts";
import { Entity } from "@/shared/base/entity.ts";

export const getIpAddress = () => axios.get(apiGetIpAddress);

export const setIpAddress = async () => {
  try {
    const response = await getIpAddress();
    const ipAddress = response?.data?.ip;
    if (ipAddress) {
      sessionStorage.setItem("ipAddress", ipAddress);
    }
  } catch (error) {
    console.error("Failed to fetch IP address:", error);
  }
};

export const getDelayStyle = (index?: number, rate?: number) => {
  return {
    "--delay": `${(index || 0) * (rate || 0.1)}s`,
  } as React.CSSProperties;
};

export const formatPayload = (payload?: any) => {
  const {
    warehouseIds,
    partnerIds,
    supplierIds,
    customerIds,
    shipperIds,
    skuIds,
    materialIds,
    storeIds,
    userIds,
    fundIds,
    skuCategoryIds,
    unitIds,
    serviceIds,
    coatingIds,
    orderIds,
    productionIds,
    ...rest
  } = (payload as any) || {};

  return {
    ...rest,
    warehouseIds: normalizeIdsField(warehouseIds),
    partnerIds: normalizeIdsField(partnerIds),
    supplierIds: normalizeIdsField(supplierIds),
    customerIds: normalizeIdsField(customerIds),
    shipperIds: normalizeIdsField(shipperIds),
    skuIds: normalizeIdsField(skuIds),
    materialIds: normalizeIdsField(materialIds),
    storeIds: normalizeIdsField(storeIds),
    userIds: normalizeIdsField(userIds),
    fundIds: normalizeIdsField(fundIds),
    skuCategoryIds: normalizeIdsField(skuCategoryIds),
    unitIds: normalizeIdsField(unitIds),
    serviceIds: normalizeIdsField(serviceIds),
    coatingIds: normalizeIdsField(coatingIds),
    orderIds: normalizeIdsField(orderIds),
    productionIds: normalizeIdsField(productionIds),
  };
};

export const randomId = (): string => {
  if (crypto.randomUUID) {
    return crypto.randomUUID();
  }

  // Fallback cho môi trường không hỗ trợ crypto.randomUUID
  return "xxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    const v = c === "x" ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });
};

export function normalizeIdsField(
  field: any[] | any | undefined,
  mapKey: string = "id",
): string[] | undefined {
  if (!field) return undefined;

  // Nếu là array object → trả về array id
  if (Array.isArray(field)) {
    return field.map((item) => {
      if (typeof item === "object") {
        return item[mapKey];
      }
      return item;
    });
  }

  // Nếu là 1 object → trả về array 1 id
  if (typeof field === "object") {
    return [field[mapKey]];
  }

  // Nếu là string / number đơn → cho vào array
  return [field];
}

interface RefreshTokenParams {
  refreshToken: string;
}

export const refreshAuthToken = async ({ refreshToken }: RefreshTokenParams) => {
  try {
    const deviceId = localStorage.getItem("deviceId") || "1";
    const timeZone = Intl.DateTimeFormat().resolvedOptions().timeZone;
    const res = await fetch(`${BASE_URL}/${publicRoutesName.refreshToken}`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-device-id": deviceId || "",
        "x-timezone": timeZone,
      },
      credentials: "include", // tương đương withCredentials: true
      body: JSON.stringify({ refreshToken }),
    });

    if (!res.ok) {
      // đọc message backend nếu có
      const errorData = await res.json().catch(() => null);
      throw new Error(errorData?.message || "Refresh token failed");
    }

    const data = await res.json();
    const loginData = data?.data;

    if (loginData) {
      localStorage.setItem("loginData", JSON.stringify(loginData));
      sessionStorage.setItem("loginData", JSON.stringify(loginData));
    }

    return loginData;
  } catch (error) {
    console.error("refreshAuthToken failed:", error);
    throw error;
  }
};

export const getFullAddress = (address?: Address | null): string => {
  if (!address) return "";

  return [address.detail, address.ward, address.state].filter(Boolean).join(", ");
};

export const hashStringToIndex = (str: string, modulo: number) => {
  let hash = 0;
  for (let i = 0; i < str.length; i++) {
    hash = (hash << 5) - hash + str.charCodeAt(i);
    hash |= 0; // convert to 32bit
  }
  return Math.abs(hash) % modulo;
};

export const getTagColorByName = (name?: string) => {
  if (!name) return "default";

  const index = hashStringToIndex(name, TAG_COLORS.length);
  return TAG_COLORS[index];
};

export function sortData<T extends Entity>(data: T[]): T[] {
  return [...data].sort((a, b) => {
    if (a.sortOrder !== undefined && b.sortOrder !== undefined) {
      return (a.sortOrder || 0) - (b.sortOrder || 0);
    }
    return new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime();
  });
}

export const getDefaultVariant = () => {
  const variantTempId = randomId();

  return {
    variants: [
      {
        tempId: variantTempId,
      },
    ],
    units: [
      {
        isBaseUnit: true,
        conversionRate: 1,
        variantUnits: [
          {
            tempId: variantTempId,
          },
        ],
      },
    ],
  };
};

export const getPublic = async ({ refreshToken }: RefreshTokenParams) => {
  try {
    const deviceId = localStorage.getItem("deviceId") || "1";
    const timeZone = Intl.DateTimeFormat().resolvedOptions().timeZone;
    const res = await fetch(`${BASE_URL}/${publicRoutesName.refreshToken}`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-device-id": deviceId || "",
        "x-timezone": timeZone,
      },
      credentials: "include", // tương đương withCredentials: true
      body: JSON.stringify({ refreshToken }),
    });

    if (!res.ok) {
      // đọc message backend nếu có
      const errorData = await res.json().catch(() => null);
      throw new Error(errorData?.message || "Refresh token failed");
    }

    const data = await res.json();
    const loginData = data?.data;

    if (loginData) {
      localStorage.setItem("loginData", JSON.stringify(loginData));
      sessionStorage.setItem("loginData", JSON.stringify(loginData));
    }

    return loginData;
  } catch (error) {
    console.error("refreshAuthToken failed:", error);
    throw error;
  }
};

// Tính toán giá từ lines
export const calculatePricesFromLines = (lines: any[] = []) => {
  const laborUnitPrice = lines
    .filter((l) => l.type === "LABOR")
    .reduce((sum, l) => sum + (l.normQuantity * (l?.unitPrice ?? 0) || 0), 0);

  const equipmentUnitPrice = lines
    .filter((l) => l.type === "EQUIPMENT")
    .reduce((sum, l) => sum + (l.normQuantity * (l?.unitPrice ?? 0) || 0), 0);
  const materialUnitPrice = lines
    .filter((l) => l.type === "MATERIAL")
    .reduce((sum, l) => sum + (l.normQuantity * (l?.unitPrice ?? 0) || 0), 0);

  return { laborUnitPrice, equipmentUnitPrice, materialUnitPrice };
};

// Cập nhật lại giá từ lines hiện tại trong form
export const updatePricesFromCurrentLines = (
  form: any,
  sectionIndex: number,
  taskIndex: number,
) => {
  const basePath = ["sections", sectionIndex, "tasks", taskIndex];
  const lines = form.getFieldValue([...basePath, "lines"]) || [];
  const { laborUnitPrice, equipmentUnitPrice, materialUnitPrice } = calculatePricesFromLines(lines);

  form.setFields([
    { name: [...basePath, "materialUnitPrice"], value: materialUnitPrice || 0 },
    { name: [...basePath, "laborUnitPrice"], value: laborUnitPrice },
    { name: [...basePath, "equipmentUnitPrice"], value: equipmentUnitPrice },
  ]);
};

// Tính thành tiền = khối lượng × đơn giá × hệ số điều chỉnh
export const calculateAmount = (
  quantity: number = 0,
  price: number = 0,
  factor: number = 1,
): number => {
  const q = Number(quantity) || 0;
  const p = Number(price) || 0;
  const f = Number(factor) || 1;
  return q * p * f;
};

// Biến một chuỗi thành viết tắt in hoa
export const stringToAcronym = (str: string): string => {
  if (!str) return "";
  const words = str.split(" ");
  const acronym = words.map((word) => word.charAt(0).toUpperCase()).join("");
  return acronym;
};

export const checkSelection = (): boolean => {
  const selection = window.getSelection();
  if (selection && selection.toString()) return true;
  return false;
};

export function pxToWidth(px: number) {
  return Math.round((px / 7) * 100) / 100;
}
export function pxToHeight(px: number) {
  return (px * 3) / 4;
}

export function isSameEntityIdOrder<T extends Entity>(current: T[], next: T[]): boolean {
  return current.length === next.length && current.every((item, idx) => item.id === next[idx]?.id);
}

export function mergePaginatedEntities<T extends Entity>(
  current: T[],
  incoming: T[],
  currentPage?: number,
): T[] {
  if (currentPage === 1) {
    return isSameEntityIdOrder(current, incoming) ? current : incoming;
  }

  if (!incoming.length) return current;

  const incomingIds = new Set(incoming.map((item) => item.id));
  const filteredCurrent = current.filter((item) => !incomingIds.has(item.id));
  const merged = [...filteredCurrent, ...incoming];

  return isSameEntityIdOrder(current, merged) ? current : merged;
}
