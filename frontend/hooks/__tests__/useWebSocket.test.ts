/**
 * useWebSocket Hook 单元测试
 */

import { renderHook, act } from '@testing-library/react'
import { useWebSocket } from '../useWebSocket'

// 模拟 WebSocket 连接
const mockConnect = jest.fn()
const mockDisconnect = jest.fn()
const mockSend = jest.fn()
const mockSubscribe = jest.fn()
const mockUnsubscribe = jest.fn()

jest.mock('@/lib/websocket/connection', () => ({
  getWebSocketConnection: jest.fn(() => ({
    connect: mockConnect,
    disconnect: mockDisconnect,
    send: mockSend,
    subscribe: mockSubscribe,
    isConnected: jest.fn(() => true),
  })),
}))

describe('useWebSocket', () => {
  beforeEach(() => {
    jest.clearAllMocks()
  })

  it('应该初始化默认状态', () => {
    const { result } = renderHook(() => useWebSocket())

    expect(result.current.isConnected).toBe(false)
    expect(result.current.isConnecting).toBe(false)
    expect(result.current.error).toBe(null)
    expect(typeof result.current.connect).toBe('function')
    expect(typeof result.current.disconnect).toBe('function')
    expect(typeof result.current.send).toBe('function')
    expect(typeof result.current.subscribe).toBe('function')
  })

  it('应该在手动调用 connect 后建立连接', async () => {
    mockConnect.mockResolvedValue(undefined)

    const { result } = renderHook(() => useWebSocket())

    await act(async () => {
      await result.current.connect()
    })

    expect(mockConnect).toHaveBeenCalled()
  })

  it('应该在 autoConnect 为 true 时自动连接', async () => {
    mockConnect.mockResolvedValue(undefined)

    const { result } = renderHook(() =>
      useWebSocket({
        url: 'ws://localhost:8080',
        autoConnect: true,
      })
    )

    // 等待自动连接
    await act(async () => {
      await new Promise(resolve => setTimeout(resolve, 0))
    })

    expect(mockConnect).toHaveBeenCalled()
  })

  it('应该在连接时调用 onConnect 回调', async () => {
    const onConnect = jest.fn()
    mockConnect.mockResolvedValue(undefined)

    const { result } = renderHook(() =>
      useWebSocket({
        url: 'ws://localhost:8080',
        onConnect,
        autoConnect: true,
      })
    )

    await act(async () => {
      await new Promise(resolve => setTimeout(resolve, 0))
    })

    expect(onConnect).toHaveBeenCalled()
  })

  it('应该在连接失败时设置错误状态', async () => {
    const onError = jest.fn()
    const connectionError = new Error('连接失败')
    mockConnect.mockRejectedValue(connectionError)

    const { result } = renderHook(() =>
      useWebSocket({
        url: 'ws://localhost:8080',
        onError,
        autoConnect: true,
      })
    )

    await act(async () => {
      await new Promise(resolve => setTimeout(resolve, 100))
    })

    expect(result.current.error).toBe(connectionError)
    expect(onError).toHaveBeenCalledWith(connectionError)
  })

  it('应该在调用 disconnect 时断开连接', () => {
    const { result } = renderHook(() => useWebSocket())

    act(() => {
      result.current.disconnect()
    })

    expect(mockDisconnect).toHaveBeenCalled()
  })

  it('应该正确发送消息', () => {
    const { result } = renderHook(() => useWebSocket())

    const testMessage = { type: 'test', data: 'hello' }

    act(() => {
      result.current.send(testMessage)
    })

    expect(mockSend).toHaveBeenCalledWith(testMessage)
  })

  it('应该正确订阅事件', () => {
    mockSubscribe.mockReturnValue(mockUnsubscribe)

    const { result } = renderHook(() => useWebSocket())

    const callback = jest.fn()
    const unsubscribe = result.current.subscribe('task_update', callback)

    expect(mockSubscribe).toHaveBeenCalledWith('task_update', callback)
    expect(typeof unsubscribe).toBe('function')

    act(() => {
      unsubscribe()
    })

    expect(mockUnsubscribe).toHaveBeenCalled()
  })

  it('应该在连接时避免重复连接', async () => {
    mockConnect.mockResolvedValue(undefined)

    const { result } = renderHook(() =>
      useWebSocket({
        url: 'ws://localhost:8080',
        autoConnect: true,
      })
    )

    // 等待第一次连接
    await act(async () => {
      await new Promise(resolve => setTimeout(resolve, 0))
    })

    // 尝试再次连接
    await act(async () => {
      await result.current.connect()
    })

    // 应该只连接一次
    expect(mockConnect).toHaveBeenCalledTimes(1)
  })

  it('应该在回调函数变化时保持连接稳定', async () => {
    const onConnect1 = jest.fn()
    const onConnect2 = jest.fn()

    const { rerender } = renderHook(
      (props) => useWebSocket(props),
      {
        initialProps: {
          url: 'ws://localhost:8080',
          onConnect: onConnect1,
        },
      }
    )

    mockConnect.mockResolvedValue(undefined)

    await act(async () => {
      await new Promise(resolve => setTimeout(resolve, 0))
    })

    expect(onConnect1).toHaveBeenCalledTimes(1)

    // 改变回调函数
    rerender({
      url: 'ws://localhost:8080',
      onConnect: onConnect2,
    })

    // 连接应该保持稳定，不会重新连接
    expect(mockConnect).toHaveBeenCalledTimes(1)
    expect(onConnect2).not.toHaveBeenCalled()
  })
})
