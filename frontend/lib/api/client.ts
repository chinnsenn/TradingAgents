/**
 * API 客户端配置和基础请求封装
 */

// ==================== API 配置 ====================

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000'

/**
 * API 响应基础结构
 */
export interface ApiResponse<T> {
  success: boolean
  data?: T
  message?: string
  error?: {
    code: string
    message: string
    details?: Record<string, unknown>
  }
  timestamp?: string
}

/**
 * 分页信息
 */
export interface Pagination {
  page: number
  limit: number
  total: number
  total_pages: number
}

/**
 * 分页响应
 */
export interface PaginatedResponse<T> {
  items: T[]
  pagination: Pagination
}

/**
 * API 错误类
 */
export class ApiError extends Error {
  code: string
  details?: Record<string, unknown>

  constructor(message: string, code: string, details?: Record<string, unknown>) {
    super(message)
    this.name = 'ApiError'
    this.code = code
    this.details = details
  }
}

// ==================== 请求封装 ====================

/**
 * 基础请求方法
 */
async function request<T>(
  endpoint: string,
  options: RequestInit = {}
): Promise<T> {
  const url = `${API_BASE_URL}${endpoint}`

  const config: RequestInit = {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...options.headers,
    },
  }

  try {
    const response = await fetch(url, config)
    const data: ApiResponse<T> = await response.json()

    if (!response.ok || !data.success) {
      throw new ApiError(
        data.error?.message || '请求失败',
        data.error?.code || 'UNKNOWN_ERROR',
        data.error?.details
      )
    }

    return data.data as T
  } catch (error) {
    if (error instanceof ApiError) {
      throw error
    }

    // 网络错误或解析错误
    throw new ApiError(
      error instanceof Error ? error.message : '网络请求失败',
      'NETWORK_ERROR'
    )
  }
}

/**
 * GET 请求
 */
export async function get<T>(endpoint: string, params?: Record<string, string | number | boolean | undefined>): Promise<T> {
  let url = endpoint

  if (params) {
    const searchParams = new URLSearchParams()
    Object.entries(params).forEach(([key, value]) => {
      if (value !== undefined && value !== null && value !== '') {
        searchParams.append(key, String(value))
      }
    })
    const queryString = searchParams.toString()
    if (queryString) {
      url = `${endpoint}?${queryString}`
    }
  }

  return request<T>(url, { method: 'GET' })
}

/**
 * POST 请求
 */
export async function post<T>(endpoint: string, body?: unknown): Promise<T> {
  return request<T>(endpoint, {
    method: 'POST',
    body: body ? JSON.stringify(body) : undefined,
  })
}

/**
 * PUT 请求
 */
export async function put<T>(endpoint: string, body?: unknown): Promise<T> {
  return request<T>(endpoint, {
    method: 'PUT',
    body: body ? JSON.stringify(body) : undefined,
  })
}

/**
 * DELETE 请求
 */
export async function del<T>(endpoint: string): Promise<T> {
  return request<T>(endpoint, { method: 'DELETE' })
}
