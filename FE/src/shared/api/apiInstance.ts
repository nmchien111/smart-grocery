import axios from "axios";
import { publicRoutesName } from "../constants/routerName";
import { apiEndpoint, BASE_URL } from "../constants/apiEndpoint";

const apiInstance = axios.create({
  baseURL: BASE_URL,
  timeout: 10000,
  withCredentials: true,
  headers: {
    "Content-Type": "application/json",
  },
});

export const isHouseholdRequest = (url?: string): boolean =>
  url === apiEndpoint.household.base || !!url?.startsWith(`${apiEndpoint.household.base}/`);

export async function attachDeviceId(config: any) {
  const deviceId = localStorage.getItem("deviceId") || "1";
  const timeZone = Intl.DateTimeFormat().resolvedOptions().timeZone;
  const ipAddress = sessionStorage.getItem("ipAddress");
  // const response = await getIpAddress();
  // const ipAddress = response?.data?.ip;
  if (deviceId) {
    return {
      ...config,
      headers: {
        ...config.headers,
        "x-device-id": deviceId,
        "x-timezone": timeZone,
        "x-ip-address": ipAddress,
      },
    };
  }
  return config;
}

apiInstance.interceptors.request.use(
  (config) => attachDeviceId(config),
  (error) => Promise.reject(error),
);

let isSessionExpired = false;

apiInstance.interceptors.response.use(
  (response) => response,
  (error) => {
    const { response } = error;
    const isLoginRequest =
      error.config?.method?.toLowerCase() === "post" &&
      error.config?.url === apiEndpoint.auth.login;

    if (response && !isLoginRequest) {
      const { status = 500 } = response || {};

      if ((status === 401 || (status === 403 && !isHouseholdRequest(error.config?.url))) && !isSessionExpired) {
        isSessionExpired = true;

        // Xóa thông tin đăng nhập
        localStorage.removeItem("loginData");
        localStorage.removeItem("data");
        sessionStorage.removeItem("loginData");

        if (!window.location.href.includes(publicRoutesName.login)) {
          if (status === 401) {
            const redirectPath =
              window.location.pathname + window.location.search + window.location.hash;
            sessionStorage.setItem("redirectPath", redirectPath);
          }
          setTimeout(() => {
            window.location.href = publicRoutesName.login;
          }, 2000);
          console.log({ response });
        }

        return Promise.reject({
          ...error,
          response: {
            ...response,
            message: "Phiên đăng nhập đã hết hạn, vui lòng đăng nhập lại.",
          },
        });
      }
    }

    return Promise.reject(error);
  },
);

export default apiInstance;
