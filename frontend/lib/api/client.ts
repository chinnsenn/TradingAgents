/**
 * API 客户端配置和基础请求封装
 * 包含认证、重试、拦截器等功能
 */

import { authManager } from "./auth";
import { API_CONFIG } from "@/config/constants/api";

// ==================== API 配置 ====================

const API_BASE_URL = API_CONFIG.BASE_URL;
const API_TIMEOUT = API_CONFIG.TIMEOUT;
const MAX_RETRIES = API_CONFIG.MAX_RETRIES;

// ==================== 类型定义 ====================

/**
 * API 响应基础结构
 */
export interface ApiResponse<T> {
  success: boolean;
  data?: T;
  message?: string;
  error?: {
    code: string;
    message: string;
    details?: Record<string, unknown>;
  };
  timestamp?: string;
}

/**
 * 分页信息
 */
export interface PaginationStats {
  total: number;
  pending: number;
  running: number;
  success: number;
  failed: number;
}

/**
 * 分页信息
 */
export interface Pagination {
  page: number;
  limit: number;
  total: number;
  total_pages: number;
  stats?: PaginationStats;
}

/**
 * 分页响应
 */
export interface PaginatedResponse<T> {
  items: T[];
  pagination: Pagination;
}

/**
 * API 错误类
 */
export class ApiError extends Error {
  code: string;
  status?: number;
  details?: Record<string, unknown>;

  constructor(
    message: string,
    code: string,
    status?: number,
    details?: Record<string, unknown>,
  ) {
    super(message);
    this.name = "ApiError";
    this.code = code;
    this.status = status;
    this.details = details;
  }
}

/**
 * 请求配置接口
 */
export interface RequestConfig extends RequestInit {
  retry?: number;
  skipAuth?: boolean;
  skipRetry?: boolean;
  url?: string;
  method?: string;
}

/**
 * 拦截器类型
 */
export type RequestInterceptor = (
  config: RequestConfig,
) => RequestConfig | Promise<RequestConfig>;
export type ResponseInterceptor<T> = (response: T) => T | Promise<T>;
export type ErrorInterceptor = (error: ApiError) => void | Promise<void>;

// ==================== 拦截器管理 ====================

class InterceptorManager {
  private requestInterceptors: RequestInterceptor[] = [];
  private responseInterceptors: Array<(response: any) => any> = [];
  private errorInterceptors: ErrorInterceptor[] = [];

  useRequest(interceptor: RequestInterceptor): void {
    this.requestInterceptors.push(interceptor);
  }

  useResponse(interceptor: ResponseInterceptor<any>): void {
    this.responseInterceptors.push(interceptor);
  }

  useError(interceptor: ErrorInterceptor): void {
    this.errorInterceptors.push(interceptor);
  }

  async runRequestInterceptors(config: RequestConfig): Promise<RequestConfig> {
    let result = config;
    for (const interceptor of this.requestInterceptors) {
      result = await interceptor(result);
    }
    return result;
  }

  async runResponseInterceptors(response: any): Promise<any> {
    let result = response;
    for (const interceptor of this.responseInterceptors) {
      result = await interceptor(result);
    }
    return result;
  }

  async runErrorInterceptors(error: ApiError): Promise<void> {
    for (const interceptor of this.errorInterceptors) {
      await interceptor(error);
    }
  }
}

export const interceptorManager = new InterceptorManager();

// ==================== 重试机制 ====================

/**
 * 延迟函数
 */
function delay(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

/**
 * 计算重试延迟（指数退避）
 */
function getRetryDelay(attempt: number): number {
  const baseDelay = 1000; // 1秒
  const maxDelay = 10000; // 10秒
  const delay = Math.min(baseDelay * Math.pow(2, attempt), maxDelay);
  return delay + Math.random() * 1000; // 添加随机抖动
}

// ==================== 请求封装 ====================

/**
 * 基础请求方法
 */
async function request<T>(
  endpoint: string,
  config: RequestConfig = {},
): Promise<T> {
  const url = `${API_BASE_URL}${endpoint}`;

  // 默认配置
  const defaultConfig: RequestConfig = {
    retry: MAX_RETRIES,
    skipAuth: false,
    skipRetry: false,
    ...config,
  };

  let attempt = 0;
  const maxAttempts = defaultConfig.retry ?? MAX_RETRIES;

  while (attempt <= maxAttempts) {
    try {
      // 运行请求拦截器
      const interceptedConfig =
        await interceptorManager.runRequestInterceptors(defaultConfig);

      // 设置超时
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), API_TIMEOUT);

      const fetchConfig: RequestInit = {
        ...interceptedConfig,
        signal: controller.signal,
        headers: {
          ...interceptedConfig.headers,
        },
      };

      // 添加认证头
      if (!interceptedConfig.skipAuth) {
        const authHeaders = await authManager.getAuthHeaders();
        fetchConfig.headers = {
          ...authHeaders,
          ...fetchConfig.headers,
        };
      }

      // 发起请求
      const response = await fetch(url, fetchConfig);
      clearTimeout(timeoutId);

      // 处理响应
      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new ApiError(
          errorData.error?.message || `HTTP ${response.status}`,
          errorData.error?.code || "HTTP_ERROR",
          response.status,
          errorData.error?.details,
        );
      }

      const data: ApiResponse<T> = await response.json();

      // 运行响应拦截器
      const result = await interceptorManager.runResponseInterceptors(
        data.data,
      );

      if (!data.success) {
        throw new ApiError(
          data.error?.message || "请求失败",
          data.error?.code || "UNKNOWN_ERROR",
          response.status,
          data.error?.details,
        );
      }

      return result as T;
    } catch (error) {
      // 如果是 ApiError 且不需要重试，直接抛出
      if (error instanceof ApiError && defaultConfig.skipRetry) {
        await interceptorManager.runErrorInterceptors(error);
        throw error;
      }

      // 如果是最后一次尝试，抛出错误
      if (attempt === maxAttempts) {
        const finalError =
          error instanceof ApiError
            ? error
            : new ApiError(
                error instanceof Error ? error.message : "网络请求失败",
                "NETWORK_ERROR",
              );
        await interceptorManager.runErrorInterceptors(finalError);
        throw finalError;
      }

      // 检查是否应该重试
      if (error instanceof ApiError) {
        // 4xx 错误不重试（客户端错误）
        if (error.status && error.status >= 400 && error.status < 500) {
          await interceptorManager.runErrorInterceptors(error);
          throw error;
        }
      }

      // 等待后重试
      attempt++;
      const delayTime = getRetryDelay(attempt - 1);
      await delay(delayTime);
    }
  }

  throw new ApiError("请求失败", "REQUEST_FAILED");
}

/**
 * GET 请求
 */
export async function get<T>(
  endpoint: string,
  params?: Record<string, string | number | boolean | undefined>,
  config?: RequestConfig,
): Promise<T> {
  let url = endpoint;

  if (params) {
    const searchParams = new URLSearchParams();
    Object.entries(params).forEach(([key, value]) => {
      if (value !== undefined && value !== null && value !== "") {
        searchParams.append(key, String(value));
      }
    });
    const queryString = searchParams.toString();
    if (queryString) {
      url = `${endpoint}?${queryString}`;
    }
  }

  return request<T>(url, { ...config, method: "GET" });
}

/**
 * POST 请求
 */
export async function post<T>(
  endpoint: string,
  body?: unknown,
  config?: RequestConfig,
): Promise<T> {
  return request<T>(endpoint, {
    ...config,
    method: "POST",
    body: body ? JSON.stringify(body) : undefined,
  });
}

/**
 * PUT 请求
 */
export async function put<T>(
  endpoint: string,
  body?: unknown,
  config?: RequestConfig,
): Promise<T> {
  return request<T>(endpoint, {
    ...config,
    method: "PUT",
    body: body ? JSON.stringify(body) : undefined,
  });
}

/**
 * DELETE 请求
 */
export async function del<T>(
  endpoint: string,
  config?: RequestConfig,
): Promise<T> {
  return request<T>(endpoint, { ...config, method: "DELETE" });
}

// ==================== 拦截器示例 ====================

// 请求日志拦截器
interceptorManager.useRequest((config) => {
  if (process.env.NODE_ENV === "development") {
    console.log(`[API] ${config.method || "GET"} ${config.url || ""}`);
  }
  return config;
});

// 响应日志拦截器
interceptorManager.useResponse((data) => {
  if (process.env.NODE_ENV === "development") {
    console.log("[API] Response:", data);
  }
  return data;
});

// 错误日志拦截器
interceptorManager.useError((error) => {
  console.error("[API] Error:", error);
});
