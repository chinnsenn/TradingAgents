'use client'

import { useState, useEffect } from 'react'
import { Metadata } from 'next'
import { useParams } from 'next/navigation'
import Link from 'next/link'
import { TaskOverview } from '@/components/live/TaskOverview'
import { ProgressChart } from '@/components/live/ProgressChart'
import { LogViewer } from '@/components/live/LogViewer'
import { mockLiveTask, mockProgressUpdates, mockLiveLogs } from '@/lib/mock/live-task'
import { AnalysisProgress } from '@/types/analysis'
import { Button } from '@/components/ui/button'
import { ArrowLeft, RefreshCw } from 'lucide-react'

export default function LiveTaskPage() {
  const params = useParams()
  const taskId = params.taskId as string

  const [task, setTask] = useState(mockLiveTask)
  const [progress, setProgress] = useState(mockProgressUpdates)
  const [logs, setLogs] = useState(mockLiveLogs)
  const [isRefreshing, setIsRefreshing] = useState(false)

  // 模拟实时更新
  useEffect(() => {
    const interval = setInterval(() => {
      // 模拟进度更新
      setProgress((prev) => {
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
      setLogs((prev) => {
        const newLog = {
          timestamp: new Date().toISOString(),
          level: 'info' as const,
          agent: '系统',
          content: `任务 ${taskId} 执行中...`,
        }
        return [...prev, newLog]
      })

      // 模拟任务完成
      setTask((prev) => {
        if (prev.progress >= 100) {
          return { ...prev, status: 'success' as const, progress: 100 }
        }
        return { ...prev, progress: Math.min(prev.progress + 2, 95) }
      })
    }, 3000)

    return () => clearInterval(interval)
  }, [taskId])

  const handleRefresh = async () => {
    setIsRefreshing(true)
    // 模拟 API 调用
    await new Promise((resolve) => setTimeout(resolve, 1000))
    setIsRefreshing(false)
  }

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
            <h1 className="text-2xl font-bold gradient-text">实时执行视图</h1>
            <p className="text-sm text-white/60">任务 ID: {taskId}</p>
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

      {/* 任务概览 */}
      <TaskOverview task={task} />

      {/* 进度和日志 */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <ProgressChart progress={progress} />
        <LogViewer logs={logs} />
      </div>
    </div>
  )
}

