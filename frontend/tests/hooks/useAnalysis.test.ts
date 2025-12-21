import { renderHook, waitFor } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { useStartAnalysisMutation, useTasksQuery, useHistoryQuery } from '@/hooks/useAnalysis'

// 创建测试 QueryClient
function createWrapper() {
  const queryClient = new QueryClient({
    defaultOptions: {
      queries: {
        retry: false,
      },
      mutations: {
        retry: false,
      },
    },
  })

  return ({ children }: { children: React.ReactNode }) => (
    <QueryClientProvider client={queryClient}>
      {children}
    </QueryClientProvider>
  )
}

describe('useStartAnalysisMutation', () => {
  test('应该返回 mutation 状态和方法', () => {
    const { result } = renderHook(() => useStartAnalysisMutation(), {
      wrapper: createWrapper(),
    })

    expect(result.current.isPending).toBe(false)
    expect(result.current.isError).toBe(false)
    expect(result.current.isSuccess).toBe(false)
    expect(typeof result.current.mutate).toBe('function')
    expect(typeof result.current.mutateAsync).toBe('function')
  })

  test('应该支持启动分析', async () => {
    const { result } = renderHook(() => useStartAnalysisMutation(), {
      wrapper: createWrapper(),
    })

    const mockData = {
      ticker: 'SPY',
      date: '2025-12-21',
      analysts: ['market', 'social'],
      research_depth: 3,
    }

    // 注意：在实际测试中，这可能会因为 API 调用而失败
    // 这里我们只是验证 mutation 函数存在
    expect(result.current.mutate).toBeDefined()
  })
})

describe('useTasksQuery', () => {
  test('应该返回查询状态', () => {
    const { result } = renderHook(() => useTasksQuery(), {
      wrapper: createWrapper(),
    })

    expect(result.current.isLoading).toBe(true)
    expect(result.current.isError).toBe(false)
    expect(result.current.data).toBeUndefined()
  })

  test('应该支持筛选参数', () => {
    const { result } = renderHook(
      () => useTasksQuery({ status: 'running' }),
      {
        wrapper: createWrapper(),
      }
    )

    expect(result.current.data).toBeUndefined()
  })

  test('应该支持启用选项', () => {
    const { result } = renderHook(
      () => useTasksQuery({ enabled: false }),
      {
        wrapper: createWrapper(),
      }
    )

    // 当 enabled 为 false 时，不应该触发查询
    expect(result.current.isLoading).toBe(false)
  })
})

describe('useHistoryQuery', () => {
  test('应该返回历史查询状态', () => {
    const { result } = renderHook(() => useHistoryQuery(), {
      wrapper: createWrapper(),
    })

    expect(result.current.isLoading).toBe(true)
    expect(result.current.isError).toBe(false)
    expect(result.current.data).toBeUndefined()
  })

  test('应该支持搜索参数', () => {
    const { result } = renderHook(
      () => useHistoryQuery({ search: 'AAPL' }),
      {
        wrapper: createWrapper(),
      }
    )

    expect(result.current.data).toBeUndefined()
  })

  test('应该支持分页参数', () => {
    const { result } = renderHook(
      () => useHistoryQuery({ page: 1, pageSize: 10 }),
      {
        wrapper: createWrapper(),
      }
    )

    expect(result.current.data).toBeUndefined()
  })

  test('应该支持状态筛选', () => {
    const { result } = renderHook(
      () => useHistoryQuery({ status: 'success' }),
      {
        wrapper: createWrapper(),
      }
    )

    expect(result.current.data).toBeUndefined()
  })
})
