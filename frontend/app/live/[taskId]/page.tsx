'use client'

import { useState, useEffect, Suspense, lazy } from 'react'
import { useParams } from 'next/navigation'
import Link from 'next/link'
import { mockLiveTask, mockProgressUpdates, mockLiveLogs } from '@/lib/mock/live-task'
import { useRealtimeTask } from '@/hooks/useRealtimeTask'
import { requestNotificationPermission, conditionalNotify, notifyTaskComplete, notifyTaskError, notifyTaskStart } from '@/lib/notifications'
import { AnalysisProgress } from '@/types/analysis'
import { Button } from '@/components/ui/button'
import { ArrowLeft, RefreshCw, Wifi, WifiOff } from 'lucide-react'
import { Badge } from '@/components/ui/badge'

// 动态导入组件，实现路由级代码分割
const TaskOverview = lazy(() => import('@/components/live/TaskOverview').then(module => ({ default: module.TaskOverview })))
const ProgressChart = lazy(() => import('@/components/live/ProgressChart').then(module => ({ default: module.ProgressChart })))
const LogViewer = lazy(() => import('@/components/live/LogViewer').then(module => ({ default: module.LogViewer })))

// 加载中占位组件
function ComponentSkeleton() {
  return (
    <div className="glass-card animate-pulse">
      <div className="p-6 space-y-4">
        <div className="h-4 bg-white/10 rounded w-3/4"></div>
        <div className="h-4 bg-white/10 rounded w-1/2"></div>
        <div className="h-32 bg-white/5 rounded"></div>
      </div>
    </div>
  )
}

export default function LiveTaskPage() {
  const params = useParams()
  const taskId = params.taskId as string

  const [isRefreshing, setIsRefreshing] = useState(false)
  const [notificationPermission, setNotificationPermission] = useState<NotificationPermission>('default')

  // 使用实时任务 Hook
  const {
    task,
    progress,
    logs,
    isConnected,
    error,
    refetch,
  } = useRealtimeTask({
    taskId,
    enabled: true,
    onTaskComplete: (completedTask) => {
      console.log('✅ 任务完成:', completedTask)
      conditionalNotify('taskComplete', () => {
        notifyTaskComplete(taskId, completedTask.ticker)
      })
    },
    onTaskError: (_, errorMsg) => {
      console.error('❌ 任务错误:', errorMsg)
      conditionalNotify('taskError', () => {
        notifyTaskError(taskId, 'SPY', errorMsg)
      })
    },
    onLogUpdate: () => {
      // 可以在这里添加日志相关的通知逻辑
    },
  })

  // 初始化通知权限
  useEffect(() => {
    requestNotificationPermission().then(permission => {
      setNotificationPermission(permission)
    })
  }, [])

  // 任务开始时发送通知
  useEffect(() => {
    if (task && task.status === 'running') {
      conditionalNotify('taskStart', () => {
        notifyTaskStart(taskId, task.ticker)
      })
    }
  }, [task, taskId])

  // 备用数据（当 WebSocket 不可用时使用）
  const [fallbackTask, setFallbackTask] = useState(mockLiveTask)
  const [fallbackProgress, setFallbackProgress] = useState(mockProgressUpdates)
  const [fallbackLogs, setFallbackLogs] = useState(mockLiveLogs)

  // 模拟实时更新（作为 WebSocket 的备用方案）
  useEffect(() => {
    // 只有在未连接到 WebSocket 且任务未完成时才启用模拟
    if (!isConnected && (!task || task.status === 'running' || task.status === 'pending')) {
      const interval = setInterval(() => {
        // 模拟进度更新
        setFallbackProgress((prev) => {
          const last = prev[prev.length - 1]
          if (last && last.progress < 100) {
            const newProgress: AnalysisProgress = {
              taskId,
              stage: 'portfolio_management',
              progress: Math.min(last.progress + 5, 100),
              currentAgent: '投资组合管理',
              agentStatus: '正在生成最终投资建议...',
            }
            return [...prev, newProgress]
          }
          return prev
        })

        // 模拟新日志
        setFallbackLogs((prev) => {
          const newLog = {
            timestamp: new Date().toISOString(),
            level: 'info' as const,
            agent: '系统',
            content: `任务 ${taskId} 执行中...`,
          }
          return [...prev, newLog]
        })

        // 模拟任务完成
        setFallbackTask((prev) => {
          if (prev.progress >= 100) {
            return { ...prev, status: 'success' as const, progress: 100 }
          }
          return { ...prev, progress: Math.min(prev.progress + 2, 95) }
        })
      }, 3000)

      return () => clearInterval(interval)
    }
  }, [taskId, isConnected, task])

  const handleRefresh = async () => {
    setIsRefreshing(true)
    try {
      await refetch()
    } catch (err) {
      console.error('刷新失败:', err)
    } finally {
      setIsRefreshing(false)
    }
  }

  // 使用实时数据或备用数据
  const currentTask = task || fallbackTask
  const currentProgress = progress ? [progress] : fallbackProgress
  const currentLogs = logs.length > 0 ? logs : fallbackLogs

  return (
    <div className="container mx-auto px-4 py-8 space-y-8">
      {/* 顶部操作栏 */}
      <div className="flex items-center justify-between">
        <div className="flex items-center space-x-4">
          <Link href="/queue">
            <Button variant="ghost" size="sm" className="glass-button">
              <ArrowLeft className="h-4 w-4 mr-2" />
              返回队列
            </Button>
          </Link>
          <div>
            <div className="flex items-center space-x-3">
              <h1 className="text-2xl font-bold gradient-text">实时执行视图</h1>
              <Badge variant={isConnected ? "success" : "secondary"} className="flex items-center space-x-1">
                {isConnected ? (
                  <>
                    <Wifi className="h-3 w-3" />
                    <span>实时连接</span>
                  </>
                ) : (
                  <>
                    <WifiOff className="h-3 w-3" />
                    <span>模拟模式</span>
                  </>
                )}
              </Badge>
            </div>
            <p className="text-sm text-white/60">任务 ID: {taskId}</p>
            {notificationPermission !== 'granted' && (
              <p className="text-xs text-amber-400">提示: 启用浏览器通知以获得任务完成提醒</p>
            )}
          </div>
        </div>
        <Button
          variant="outline"
          size="sm"
          onClick={handleRefresh}
          disabled={isRefreshing}
          className="glass-button"
        >
          <RefreshCw className={`h-4 w-4 mr-2 ${isRefreshing ? 'animate-spin' : ''}`} />
          刷新
        </Button>
      </div>

      {/* 错误提示 */}
      {error && (
        <div className="bg-red-500/10 border border-red-500/20 rounded-lg p-4">
          <p className="text-red-400 text-sm">⚠️ {error}</p>
        </div>
      )}

      {/* 任务概览 */}
      <Suspense fallback={<ComponentSkeleton />}>
        <TaskOverview task={currentTask} />
      </Suspense>

      {/* 进度和日志 */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Suspense fallback={<ComponentSkeleton />}>
          <ProgressChart progress={currentProgress} />
        </Suspense>
        <Suspense fallback={<ComponentSkeleton />}>
          <LogViewer logs={currentLogs} />
        </Suspense>
      </div>
    </div>
  )
}

