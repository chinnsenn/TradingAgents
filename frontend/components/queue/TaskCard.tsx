import Link from 'next/link'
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

export function TaskCard({ task }: TaskCardProps) {
  const getStatusIcon = () => {
    switch (task.status) {
      case 'pending':
        return <Clock className="h-4 w-4" />
      case 'running':
        return <Play className="h-4 w-4 animate-pulse" />
      case 'success':
        return <CheckCircle className="h-4 w-4" />
      case 'failed':
        return <XCircle className="h-4 w-4" />
      default:
        return <Clock className="h-4 w-4" />
    }
  }

  const getStatusColor = () => {
    switch (task.status) {
      case 'pending':
        return 'warning'
      case 'running':
        return 'info'
      case 'success':
        return 'success'
      case 'failed':
        return 'error'
      default:
        return 'secondary'
    }
  }

  const getStatusText = () => {
    switch (task.status) {
      case 'pending':
        return '等待中'
      case 'running':
        return '运行中'
      case 'success':
        return '已完成'
      case 'failed':
        return '已失败'
      default:
        return '未知'
    }
  }

  const getAnalystsText = (analysts: string[]) => {
    const analystMap: Record<string, string> = {
      market: '市场',
      social: '社交',
      news: '新闻',
      fundamentals: '基本面',
    }
    return analysts.map(a => analystMap[a] || a).join(', ')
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
              <p className="text-sm text-white/60 mt-1">{formatDateTime(new Date(task.date))}</p>
            </div>
          </div>
          <Badge variant={getStatusColor() as any} className="flex items-center space-x-1">
            {getStatusIcon()}
            <span>{getStatusText()}</span>
          </Badge>
        </div>
      </CardHeader>

      <CardContent className="space-y-4">
        {/* 进度条 */}
        {task.status === 'running' && (
          <div className="space-y-2">
            <div className="flex items-center justify-between text-sm">
              <span className="text-white/70">进度</span>
              <span className="text-white font-medium">{task.progress}%</span>
            </div>
            <Progress value={task.progress} className="h-2" />
            {task.currentAgent && (
              <p className="text-xs text-white/60">
                当前执行: {task.currentAgent}
              </p>
            )}
          </div>
        )}

        {/* 任务摘要 */}
        <p className="text-sm text-white/80">{task.summary}</p>

        {/* 分析师信息 */}
        <div className="flex items-center space-x-2 text-sm">
          <span className="text-white/60">分析师:</span>
          <span className="text-white">{getAnalystsText(task.config.analysts)}</span>
        </div>

        {/* 研究深度 */}
        <div className="flex items-center space-x-2 text-sm">
          <span className="text-white/60">深度:</span>
          <span className="text-white">{task.config.researchDepth} 级</span>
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
          <div className="flex items-center justify-between text-sm pt-2 border-t border-white/10">
            <span className="text-white/60">预估成本:</span>
            <span className="text-white font-mono">
              ${task.config.estimatedCost.toFixed(2)}
            </span>
          </div>
        )}

        {/* 时间信息 */}
        <div className="text-xs text-white/50 space-y-1">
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
            <Link href={`/history`} className="flex-1">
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
