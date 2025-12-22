/**
 * API 配置常量
 * 包含API基础URL、超时时间、重试次数等配置
 */

export const API_CONFIG = {
  BASE_URL: process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000',
  TIMEOUT: parseInt(process.env.NEXT_PUBLIC_API_TIMEOUT || '30000', 10),
  MAX_RETRIES: parseInt(process.env.NEXT_PUBLIC_MAX_RETRIES || '3', 10),
  RETRY_DELAY: {
    BASE: 1000, // 1秒
    MAX: 10000, // 10秒
  },
} as const
