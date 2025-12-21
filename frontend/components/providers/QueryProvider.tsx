'use client'

/**
 * TanStack Query Provider
 * 用于全局状态管理和数据缓存
 */

import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { useState, type ReactNode } from 'react'

interface QueryProviderProps {
  children: ReactNode
}

export function QueryProvider({ children }: QueryProviderProps) {
  const [queryClient] = useState(
    () =>
      new QueryClient({
        defaultOptions: {
          queries: {
            // 数据过期时间: 5分钟
            staleTime: 5 * 60 * 1000,
            // 缓存时间: 10分钟
            gcTime: 10 * 60 * 1000,
            // 窗口获取焦点时不自动重新获取
            refetchOnWindowFocus: false,
            // 重试次数
            retry: 1,
          },
          mutations: {
            // 重试次数
            retry: 0,
          },
        },
      })
  )

  return (
    <QueryClientProvider client={queryClient}>
      {children}
    </QueryClientProvider>
  )
}
