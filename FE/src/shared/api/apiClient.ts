import dayjs from "dayjs";
import apiInstance, { isHouseholdScopedRequest } from "./apiInstance";
import { ApiResponse } from "../interfaces/api";
import { apiEndpoint } from "../constants/apiEndpoint";

const getMessage = (statusCode: number): string | null => {
  if (statusCode === 401 || statusCode === 403) {
    return "Phiên đăng nhập đã hết hạn, vui lòng đăng nhập lại.";
  }
  return null;
};

const throwError = (error: any, isLoginRequest = false, householdScopedRequest = false) => {
  const { statusCode = 500, message = "Máy chủ gặp sự cố", errors } = error.response?.data || {};
  if (householdScopedRequest && statusCode === 401 && message === "Insufficient permissions") {
    return { statusCode, message: "Bạn không có quyền thực hiện thao tác này.", errors: [] };
  }
  if (isLoginRequest && statusCode === 401) {
    return {
      statusCode,
      message: "Tên đăng nhập hoặc mật khẩu không chính xác.",
      errors: [],
    };
  }
  if ((isLoginRequest || householdScopedRequest) && statusCode === 403) {
    return { statusCode, message, errors: [] };
  }
  return {
    statusCode,
    message: getMessage(statusCode) || message,
    errors: statusCode === 401 || statusCode === 403 || !Array.isArray(errors) ? [] : errors,
  };
};

export const parseDynamicParams = (
  url: string,
  payload: any,
): { url: string; errorResponse?: ApiResponse } => {
  try {
    const pattern = /:([a-zA-Z0-9_]+Id)/g;

    let match;
    let newUrl = url;
    while ((match = pattern.exec(url)) !== null) {
      const field = match[1]; // vd: productId
      if (!payload || typeof payload[field] !== "string") {
        return {
          url,
          errorResponse: {
            statusCode: 400,
            success: false,
            message: `${field}.missing`,
            menu: [],
            detailError: [{ field, message: `${field}.missing` }],
          },
        };
      }

      // thay vào url
      newUrl = newUrl.replace(`:${field}`, payload[field]);
      delete payload[field]; // xoá khỏi body/params để tránh bị gửi đi
    }
    return { url: newUrl };
  } catch (error) {
    console.error("Error parsing dynamic params:", error);
    return {
      url,
      errorResponse: {
        statusCode: 500,
        success: false,
        message: "url.parsing.error",
        menu: [],
        detailError: [{ field: "url", message: "url.parsing.error" }],
      },
    };
  }
};

// Hàm GET
export const getData = async <T>(url: string, params?: any) => {
  try {
    const { url: parsedUrl, errorResponse } = parseDynamicParams(url, params);
    if (errorResponse) {
      throw {
        ...errorResponse,
        response: { data: errorResponse },
      };
    }

    if (params?.startAt && params?.endAt) {
      params.startAt = dayjs(params.startAt).startOf("date").toISOString();
      params.endAt = dayjs(params.endAt).endOf("date").toISOString();
    }

    const res = await apiInstance.get<ApiResponse<T>>(parsedUrl, { params });
    return res.data;
  } catch (err) {
    throw throwError(err, false, isHouseholdScopedRequest(url));
  }
};

// Hàm POST
export const postData = async <T>(url: string, data: any) => {
  try {
    const { url: parsedUrl, errorResponse } = parseDynamicParams(url, data);

    if (errorResponse) {
      throw {
        ...errorResponse,
        response: { data: errorResponse },
      };
    }

    const res = await apiInstance.post<ApiResponse<T>>(parsedUrl, data);
    return res.data;
  } catch (err) {
    throw throwError(err, url === apiEndpoint.auth.login, isHouseholdScopedRequest(url));
  }
};

// Hàm PUT
export const putData = async <T>(url: string, data: any) => {
  try {
    const { url: parsedUrl, errorResponse } = parseDynamicParams(url, data);
    if (errorResponse) {
      throw {
        ...errorResponse,
        response: { data: errorResponse },
      };
    }

    const res = await apiInstance.put<ApiResponse<T>>(parsedUrl, data);
    return res.data;
  } catch (err) {
    throw throwError(err, false, isHouseholdScopedRequest(url));
  }
};

export const patchData = async <T>(url: string, data: any) => {
  try {
    const { url: parsedUrl, errorResponse } = parseDynamicParams(url, data);
    if (errorResponse) {
      throw {
        ...errorResponse,
        response: { data: errorResponse },
      };
    }

    const res = await apiInstance.patch<ApiResponse<T>>(parsedUrl, data);
    return res.data;
  } catch (err) {
    throw throwError(err, false, isHouseholdScopedRequest(url));
  }
};

// Hàm DELETE
export const deleteData = async <T>(url: string, params?: any): Promise<ApiResponse<T>> => {
  try {
    const { url: parsedUrl, errorResponse } = parseDynamicParams(url, params);
    if (errorResponse) {
      throw {
        ...errorResponse,
        response: { data: errorResponse },
      };
    }

    const response = await apiInstance.delete<ApiResponse<T>>(parsedUrl);

    return response.data;
  } catch (error: any) {
    throw throwError(error, false, isHouseholdScopedRequest(url));
  }
};

// Hàm DELETE nhieu
export const deleteMultiData = async <T>(url: string, data?: any): Promise<ApiResponse<T>> => {
  try {
    const response = await apiInstance.delete<ApiResponse<T>>(url, {
      data: data,
    });
    return response.data;
  } catch (error: any) {
    throw throwError(error);
  }
};
