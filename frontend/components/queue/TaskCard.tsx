import Link from 'next/link'
import React from 'react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Progress } from '@/components/ui/progress'
import { AnalysisTask } from '@/types/analysis'
import { formatDateTime } from '@/lib/utils'
import {
  Clock,
  Play,
  CheckCircle,
  XCircle,
  ExternalLink,
  AlertCircle,
  TrendingUp
} from 'lucide-react'
import { cn } from '@/lib/utils'

interface TaskCardProps {
  task: AnalysisTask
}

// 提取状态配置为模块级常量，避免每次渲染都重新创建
const STATUS_CONFIG = {
  pending: {
    icon: Clock,
    color: 'warning' as const,
    text: '等待中',
  },
  running: {
    icon: Play,
    color: 'info' as const,
    text: '运行中',
  },
  success: {
    icon: CheckCircle,
    color: 'success' as const,
    text: '已完成',
  },
  failed: {
    icon: XCircle,
    color: 'error' as const,
    text: '已失败',
  },
  cancelled: {
    icon: XCircle,
    color: 'secondary' as const,
    text: '已取消',
  },
}

// 分析师映射表
const ANALYST_MAP: Record<string, string> = {
  market: '市场',
  social: '社交',
  news: '新闻',
  fundamentals: '基本面',
}

function TaskCardComponent({ task }: TaskCardProps) {
  const statusConfig = STATUS_CONFIG[task.status] || STATUS_CONFIG.pending
  const StatusIcon = statusConfig.icon

  const getAnalystsText = (analysts: string[]) => {
    return analysts.map(a => ANALYST_MAP[a] || a).join(', ')
  }

  return (
    <Card className={cn(
      'glass-card hover-card transition-all duration-200',
      task.status === 'running' && 'border-blue-500/30 shadow-lg shadow-blue-500/20'
    )}>
      <CardHeader className="pb-3">
        <div className="flex items-start justify-between">
          <div className="flex items-center space-x-3">
            <div className="p-2 rounded-lg bg-blue-500/10">
              <TrendingUp className="h-5 w-5 text-blue-400" />
            </div>
            <div>
              <CardTitle className="text-xl font-bold">{task.ticker}</CardTitle>
              <p className="text-sm text-muted-foreground mt-1">{formatDateTime(new Date(task.date))}</p>
            </div>
          </div>
          <Badge variant={statusConfig.color} className="flex items-center space-x-1">
            <StatusIcon className={cn(
              "h-4 w-4",
              task.status === 'running' && "animate-pulse"
            )} />
            <span>{statusConfig.text}</span>
          </Badge>
        </div>
      </CardHeader>

      <CardContent className="space-y-4">
        {/* 进度条 */}
        {task.status === 'running' && (
          <div className="space-y-2">
            <div className="flex items-center justify-between text-sm">
              <span className="text-muted-foreground">进度</span>
              <span className="text-foreground font-medium">{task.progress}%</span>
            </div>
            <Progress value={task.progress} className="h-2" />
            {task.currentAgent && (
              <p className="text-xs text-muted-foreground">
                当前执行: {task.currentAgent}
              </p>
            )}
          </div>
        )}

        {/* 任务摘要 */}
        <p className="text-sm text-muted-foreground">{task.summary}</p>

        {/* 最终决策（仅成功后显示） */}
        {task.status === 'success' && task.recommendation && (
          <div className="p-3 rounded-lg bg-green-500/10 border border-green-500/20">
            <h4 className="text-sm font-medium text-green-400 mb-1">最终决策</h4>
            <p className="text-sm text-foreground">{task.recommendation}</p>
          </div>
        )}

        {/* 分析师信息 */}
        <div className="flex items-center space-x-2 text-sm">
          <span className="text-muted-foreground">分析师:</span>
          <span className="text-foreground">{getAnalystsText(task.config.analysts)}</span>
        </div>

        {/* 研究深度 */}
        <div className="flex items-center space-x-2 text-sm">
          <span className="text-muted-foreground">深度:</span>
          <span className="text-foreground">{task.config.researchDepth} 级</span>
        </div>

        {/* 错误信息 */}
        {task.status === 'failed' && task.error && (
          <div className="p-3 rounded-lg bg-red-500/10 border border-red-500/20 flex items-start space-x-2">
            <AlertCircle className="h-4 w-4 text-red-400 mt-0.5 flex-shrink-0" />
            <p className="text-sm text-red-300">{task.error}</p>
          </div>
        )}

        {/* 成本信息 */}
        {task.config.estimatedCost && (
          <div className="flex items-center justify-between text-sm pt-2 border-t border-[var(--glass-border)]">
            <span className="text-muted-foreground">预估成本:</span>
            <span className="text-foreground font-mono">
              ${task.config.estimatedCost.toFixed(2)}
            </span>
          </div>
        )}

        {/* 时间信息 */}
        <div className="text-xs text-muted-foreground/70 space-y-1">
          <p>创建时间: {formatDateTime(new Date(task.createdAt))}</p>
          {task.startedAt && (
            <p>开始时间: {formatDateTime(new Date(task.startedAt))}</p>
          )}
          {task.completedAt && (
            <p>完成时间: {formatDateTime(new Date(task.completedAt))}</p>
          )}
        </div>

        {/* 操作按钮 */}
        <div className="flex space-x-2 pt-2">
          {task.status === 'running' && (
            <Link href={`/live/${task.id}`} className="flex-1">
              <Button className="w-full glass-button">
                <ExternalLink className="h-4 w-4 mr-2" />
                查看详情
              </Button>
            </Link>
          )}
          {task.status === 'success' && (
            <Link href={`/live/${task.id}`} className="flex-1">
              <Button variant="outline" className="w-full">
                <ExternalLink className="h-4 w-4 mr-2" />
                查看报告
              </Button>
            </Link>
          )}
          {task.status === 'pending' && (
            <Button variant="outline" className="w-full" disabled>
              <Clock className="h-4 w-4 mr-2" />
              等待处理
            </Button>
          )}
        </div>
      </CardContent>
    </Card>
  )
}

// 使用 React.memo 优化性能，避免不必要的重渲染
export const TaskCard = React.memo(TaskCardComponent, (prevProps, nextProps) => {
  // 只在 task.id、task.status、task.recommendation 或 task.progress 变化时重新渲染
  return (
    prevProps.task.id === nextProps.task.id &&
    prevProps.task.status === nextProps.task.status &&
    prevProps.task.progress === nextProps.task.progress &&
    prevProps.task.currentAgent === nextProps.task.currentAgent &&
    prevProps.task.error === nextProps.task.error &&
    prevProps.task.recommendation === nextProps.task.recommendation
  )
})

TaskCard.displayName = 'TaskCard'
