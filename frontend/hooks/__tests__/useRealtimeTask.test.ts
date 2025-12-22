/**
 * useRealtimeTask Hook 单元测试
 */

import { renderHook, act } from '@testing-library/react'
import { useRealtimeTask } from '../useRealtimeTask'

// 模拟 useWebSocket
jest.mock('../useWebSocket', () => ({
  useWebSocket: jest.fn(() => ({
    isConnected: true,
    subscribe: jest.fn(() => jest.fn()),
  })),
}))

// 模拟 API 函数
jest.mock('@/lib/api/analysis', () => ({
  getTaskStatus: jest.fn(),
  getTaskResult: jest.fn(),
  transformTaskResponse: jest.fn((data) => data),
}))

// 模拟 React Query
jest.mock('@tanstack/react-query', () => ({
  useQuery: jest.fn(() => ({
    data: null,
    refetch: jest.fn(),
  })),
}))

describe('useRealtimeTask', () => {
  const mockTaskId = 'task-123'

  beforeEach(() => {
    jest.clearAllMocks()
  })

  it('应该初始化默认状态', () => {
    const { result } = renderHook(() =>
      useRealtimeTask({
        taskId: mockTaskId,
      })
    )

    expect(result.current.task).toBe(null)
    expect(result.current.progress).toBe(null)
    expect(result.current.logs).toEqual([])
    expect(result.current.isConnected).toBe(true)
    expect(result.current.error).toBe(null)
    expect(typeof result.current.refetch).toBe('function')
  })

  it('应该在任务完成时调用 onTaskComplete 回调', () => {
    const onTaskComplete = jest.fn()

    const { result } = renderHook(() =>
      useRealtimeTask({
        taskId: mockTaskId,
        onTaskComplete,
      })
    )

    // 获取 subscribe 函数
    const { subscribe } = (require('../useWebSocket') as any).useWebSocket.mock.results[0].value

    // 模拟任务完成事件
    const mockTask = {
      id: mockTaskId,
      status: 'success',
      ticker: 'AAPL',
    }

    act(() => {
      // 找到 task_complete 订阅并调用
      const subscriptions = subscribe.mock.calls
      const completeSubscription = subscriptions.find(
        (call: any[]) => call[0] === 'task_complete'
      )
      if (completeSubscription) {
        completeSubscription[1]({
          type: 'task_complete',
          taskId: mockTaskId,
          data: mockTask,
        })
      }
    })

    expect(onTaskComplete).toHaveBeenCalledWith(mockTask)
  })

  it('应该在任务错误时调用 onTaskError 回调', () => {
    const onTaskError = jest.fn()

    const { result } = renderHook(() =>
      useRealtimeTask({
        taskId: mockTaskId,
        onTaskError,
      })
    )

    // 获取 subscribe 函数
    const { subscribe } = (require('../useWebSocket') as any).useWebSocket.mock.results[0].value

    // 模拟任务错误事件
    const errorMessage = '任务执行失败'

    act(() => {
      // 找到 task_error 订阅并调用
      const subscriptions = subscribe.mock.calls
      const errorSubscription = subscriptions.find(
        (call: any[]) => call[0] === 'task_error'
      )
      if (errorSubscription) {
        errorSubscription[1]({
          type: 'task_error',
          taskId: mockTaskId,
          data: { error: errorMessage },
        })
      }
    })

    expect(onTaskError).toHaveBeenCalledWith(
      expect.objectContaining({ error: errorMessage }),
      errorMessage
    )
  })

  it('应该在日志更新时正确添加日志', () => {
    const onLogUpdate = jest.fn()

    const { result } = renderHook(() =>
      useRealtimeTask({
        taskId: mockTaskId,
        onLogUpdate,
      })
    )

    // 获取 subscribe 函数
    const { subscribe } = (require('../useWebSocket') as any).useWebSocket.mock.results[0].value

    // 模拟日志更新事件
    const newLog = {
      timestamp: '2024-01-01T00:00:00Z',
      level: 'info' as const,
      agent: 'test-agent',
      content: '测试日志',
    }

    act(() => {
      // 找到 log_update 订阅并调用
      const subscriptions = subscribe.mock.calls
      const logSubscription = subscriptions.find(
        (call: any[]) => call[0] === 'log_update'
      )
      if (logSubscription) {
        logSubscription[1]({
          type: 'log_update',
          taskId: mockTaskId,
          data: newLog,
        })
      }
    })

    // 验证日志已添加
    expect(result.current.logs).toHaveLength(1)
    expect(result.current.logs[0]).toEqual(newLog)

    // 验证回调接收到正确的日志数组
    expect(onLogUpdate).toHaveBeenCalledWith([newLog])
  })

  it('应该在多个日志更新时正确维护日志数组', () => {
    const onLogUpdate = jest.fn()

    const { result } = renderHook(() =>
      useRealtimeTask({
        taskId: mockTaskId,
        onLogUpdate,
      })
    )

    // 获取 subscribe 函数
    const { subscribe } = (require('../useWebSocket') as any).useWebSocket.mock.results[0].value

    // 添加第一个日志
    act(() => {
      const subscriptions = subscribe.mock.calls
      const logSubscription = subscriptions.find(
        (call: any[]) => call[0] === 'log_update'
      )
      if (logSubscription) {
        logSubscription[1]({
          type: 'log_update',
          taskId: mockTaskId,
          data: { timestamp: '2024-01-01T00:00:00Z', level: 'info', agent: 'agent1', content: '日志1' },
        })
      }
    })

    // 添加第二个日志
    act(() => {
      const subscriptions = subscribe.mock.calls
      const logSubscription = subscriptions.find(
        (call: any[]) => call[0] === 'log_update'
      )
      if (logSubscription) {
        logSubscription[1]({
          type: 'log_update',
          taskId: mockTaskId,
          data: { timestamp: '2024-01-01T00:00:01Z', level: 'info', agent: 'agent2', content: '日志2' },
        })
      }
    })

    // 验证有两个日志
    expect(result.current.logs).toHaveLength(2)
    expect(onLogUpdate).toHaveBeenCalledTimes(2)

    // 验证第二次调用时接收到了两个日志
    expect(onLogUpdate).toHaveBeenLastCalledWith([
      expect.objectContaining({ content: '日志1' }),
      expect.objectContaining({ content: '日志2' }),
    ])
  })

  it('应该在 enabled 为 false 时禁用 Hook', () => {
    const { result } = renderHook(() =>
      useRealtimeTask({
        taskId: mockTaskId,
        enabled: false,
      })
    )

    // 当 enabled 为 false 时，不应该订阅事件
    const { subscribe } = (require('../useWebSocket') as any).useWebSocket.mock.results[0].value

    expect(subscribe).not.toHaveBeenCalled()
  })

  it('应该在任务状态变化时计算正确的进度', () => {
    // 模拟任务数据
    const mockTask = {
      id: mockTaskId,
      task_id: mockTaskId,
      ticker: 'AAPL',
      date: '2024-01-01',
      status: 'running' as const,
      progress: 50,
      stage: 'analysis',
      currentAgent: '市场分析师',
      created_at: '2024-01-01T00:00:00Z',
      updated_at: '2024-01-01T00:00:00Z',
    }

    const { useQuery } = require('@tanstack/react-query') as any
    useQuery.mockReturnValue({
      data: mockTask,
      refetch: jest.fn(),
    })

    const { result } = renderHook(() =>
      useRealtimeTask({
        taskId: mockTaskId,
      })
    )

    expect(result.current.task).toEqual(mockTask)
    expect(result.current.progress).toEqual(
      expect.objectContaining({
        taskId: mockTaskId,
        progress: 50,
        currentAgent: '市场分析师',
      })
    )
  })
})
