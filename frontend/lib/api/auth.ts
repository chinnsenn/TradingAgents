/**
 * API 认证机制
 * Bearer Token 管理
 */

// ==================== 类型定义 ====================

/**
 * 认证令牌接口
 */
export interface AuthToken {
  access_token: string
  refresh_token?: string
  token_type: string
  expires_in: number
}

/**
 * 用户信息接口
 */
export interface UserInfo {
  id: string
  email: string
  name: string
  role: string
}

/**
 * 认证状态接口
 */
export interface AuthState {
  isAuthenticated: boolean
  user: UserInfo | null
  token: AuthToken | null
  isLoading: boolean
}

// ==================== 常量配置 ====================

const TOKEN_KEY = 'tradingagents_auth_token'
const REFRESH_TOKEN_KEY = 'tradingagents_refresh_token'
const USER_KEY = 'tradingagents_user_info'

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000'
const TOKEN_REFRESH_THRESHOLD = 5 * 60 * 1000 // 5分钟

// ==================== 工具函数 ====================

/**
 * 从 localStorage 获取令牌
 */
function getTokenFromStorage(): AuthToken | null {
  if (typeof window === 'undefined') return null

  try {
    const tokenStr = localStorage.getItem(TOKEN_KEY)
    if (!tokenStr) return null

    const token = JSON.parse(tokenStr) as AuthToken

    // 检查令牌是否过期
    if (isTokenExpired(token)) {
      clearAuthData()
      return null
    }

    return token
  } catch (error) {
    console.error('获取令牌失败:', error)
    clearAuthData()
    return null
  }
}

/**
 * 保存令牌到 localStorage
 */
function saveTokenToStorage(token: AuthToken): void {
  if (typeof window === 'undefined') return

  try {
    localStorage.setItem(TOKEN_KEY, JSON.stringify(token))

    if (token.refresh_token) {
      localStorage.setItem(REFRESH_TOKEN_KEY, token.refresh_token)
    }
  } catch (error) {
    console.error('保存令牌失败:', error)
  }
}

/**
 * 保存用户信息到 localStorage
 */
function saveUserToStorage(user: UserInfo): void {
  if (typeof window === 'undefined') return

  try {
    localStorage.setItem(USER_KEY, JSON.stringify(user))
  } catch (error) {
    console.error('保存用户信息失败:', error)
  }
}

/**
 * 获取用户信息
 */
function getUserFromStorage(): UserInfo | null {
  if (typeof window === 'undefined') return null

  try {
    const userStr = localStorage.getItem(USER_KEY)
    return userStr ? JSON.parse(userStr) as UserInfo : null
  } catch (error) {
    console.error('获取用户信息失败:', error)
    return null
  }
}

/**
 * 清除所有认证数据
 */
function clearAuthData(): void {
  if (typeof window === 'undefined') return

  try {
    localStorage.removeItem(TOKEN_KEY)
    localStorage.removeItem(REFRESH_TOKEN_KEY)
    localStorage.removeItem(USER_KEY)
  } catch (error) {
    console.error('清除认证数据失败:', error)
  }
}

/**
 * 检查令牌是否过期
 */
function isTokenExpired(token: AuthToken): boolean {
  try {
    // 解码 JWT 获取过期时间（简化处理）
    const payload = JSON.parse(atob(token.access_token.split('.')[1]))
    const expirationTime = payload.exp * 1000
    const currentTime = Date.now()

    return currentTime >= expirationTime - TOKEN_REFRESH_THRESHOLD
  } catch (error) {
    // 如果无法解析 JWT，假设令牌已过期
    return true
  }
}

/**
 * 刷新令牌
 */
async function refreshAccessToken(refreshToken: string): Promise<AuthToken | null> {
  try {
    const response = await fetch(`${API_BASE_URL}/api/v1/auth/refresh`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ refresh_token: refreshToken }),
    })

    if (!response.ok) {
      throw new Error('刷新令牌失败')
    }

    const data = await response.json()
    return data.success ? data.data as AuthToken : null
  } catch (error) {
    console.error('刷新令牌失败:', error)
    return null
  }
}

// ==================== 认证管理器 ====================

/**
 * 认证管理器类
 */
class AuthManager {
  private token: AuthToken | null = null
  private user: UserInfo | null = null
  private isRefreshing = false
  private refreshCallbacks: Array<(token: AuthToken) => void> = []

  constructor() {
    // 初始化时从 localStorage 加载令牌
    this.token = getTokenFromStorage()
    this.user = getUserFromStorage()

    // 定期检查令牌过期
    if (typeof window !== 'undefined') {
      setInterval(() => {
        this.checkTokenExpiration()
      }, 60 * 1000) // 每分钟检查一次
    }
  }

  /**
   * 获取当前令牌
   */
  getToken(): AuthToken | null {
    return this.token
  }

  /**
   * 获取当前用户信息
   */
  getUser(): UserInfo | null {
    return this.user
  }

  /**
   * 检查是否已认证
   */
  isAuthenticated(): boolean {
    return this.token !== null && !isTokenExpired(this.token)
  }

  /**
   * 登录
   */
  async login(email: string, password: string): Promise<{ success: boolean; user?: UserInfo; error?: string }> {
    try {
      const response = await fetch(`${API_BASE_URL}/api/v1/auth/login`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ email, password }),
      })

      const data = await response.json()

      if (!data.success) {
        return { success: false, error: data.error?.message || '登录失败' }
      }

      const token = data.data.token as AuthToken
      const user = data.data.user as UserInfo

      this.token = token
      this.user = user

      saveTokenToStorage(token)
      saveUserToStorage(user)

      return { success: true, user }
    } catch (error) {
      console.error('登录失败:', error)
      return { success: false, error: '网络错误，请重试' }
    }
  }

  /**
   * 登出
   */
  logout(): void {
    this.token = null
    this.user = null
    clearAuthData()
  }

  /**
   * 设置令牌（用于自动登录）
   */
  setToken(token: AuthToken, user?: UserInfo): void {
    this.token = token
    if (user) {
      this.user = user
      saveUserToStorage(user)
    }
    saveTokenToStorage(token)
  }

  /**
   * 检查令牌过期
   */
  private async checkTokenExpiration(): Promise<void> {
    if (!this.token || !this.isRefreshing) {
      return
    }

    if (isTokenExpired(this.token)) {
      await this.refreshToken()
    }
  }

  /**
   * 刷新令牌
   */
  async refreshToken(): Promise<AuthToken | null> {
    // 如果正在刷新，等待刷新完成
    if (this.isRefreshing) {
      return new Promise((resolve) => {
        this.refreshCallbacks.push(resolve)
      })
    }

    this.isRefreshing = true

    try {
      const refreshToken = localStorage.getItem(REFRESH_TOKEN_KEY)
      if (!refreshToken) {
        throw new Error('没有刷新令牌')
      }

      const newToken = await refreshAccessToken(refreshToken)

      if (newToken) {
        this.token = newToken
        saveTokenToStorage(newToken)

        // 通知所有等待的回调
        this.refreshCallbacks.forEach(callback => callback(newToken))
        this.refreshCallbacks = []

        return newToken
      } else {
        // 刷新失败，清除认证信息
        this.logout()
        return null
      }
    } catch (error) {
      console.error('刷新令牌失败:', error)
      this.logout()
      return null
    } finally {
      this.isRefreshing = false
    }
  }

  /**
   * 获取认证头
   */
  async getAuthHeaders(): Promise<Record<string, string>> {
    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
    }

    if (this.token) {
      // 如果令牌即将过期，先刷新
      if (isTokenExpired(this.token)) {
        const newToken = await this.refreshToken()
        if (newToken) {
          headers['Authorization'] = `Bearer ${newToken.access_token}`
        }
      } else {
        headers['Authorization'] = `Bearer ${this.token.access_token}`
      }
    }

    return headers
  }
}

// ==================== 导出单例 ====================

export const authManager = new AuthManager()

// ==================== 导出工具函数 ====================

export {
  getTokenFromStorage,
  saveTokenToStorage,
  getUserFromStorage,
  saveUserToStorage,
  clearAuthData,
  isTokenExpired,
  refreshAccessToken,
}
