import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Progress } from '@/components/ui/progress'
import { AnalysisTask, AnalysisStatus } from '@/types/analysis'
import { formatDateTime } from '@/lib/utils'
import { ANALYST_TEAMS } from '@/config/constants/analysis'
import { Activity, TrendingUp, DollarSign, AlertTriangle, CheckCircle, XCircle, Clock } from 'lucide-react'

interface TaskOverviewProps {
  task: AnalysisTask
}

export function TaskOverview({ task }: TaskOverviewProps) {
  const stageInfo = {
    name: task.stage || '未知阶段',
    description: task.currentAgent || '',
  }

  const getAnalystsText = (analysts: string[]) => {
    const analystMap = ANALYST_TEAMS.reduce((acc, team) => {
      acc[team.id] = team.name
      return acc
    }, {} as Record<string, string>)
    return analysts.map(a => analystMap[a] || a).join(', ')
  }

  // 根据状态获取状态配置
  const getStatusConfig = (status: AnalysisStatus) => {
    switch (status) {
      case 'success':
        return { icon: CheckCircle, label: '已完成', variant: 'success' as const, animate: false }
      case 'failed':
        return { icon: XCircle, label: '失败', variant: 'destructive' as const, animate: false }
      case 'running':
        return { icon: Activity, label: '运行中', variant: 'info' as const, animate: true }
      case 'pending':
        return { icon: Clock, label: '等待中', variant: 'secondary' as const, animate: true }
      default:
        return { icon: Activity, label: status, variant: 'secondary' as const, animate: false }
    }
  }

  const statusConfig = getStatusConfig(task.status)
  const StatusIcon = statusConfig.icon

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
      {/* 任务基本信息 */}
      <Card className="lg:col-span-2 glass-card">
        <CardHeader>
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-3">
              <div className="p-2 rounded-lg bg-blue-500/10">
                <TrendingUp className="h-6 w-6 text-blue-400" />
              </div>
              <div>
                <CardTitle className="text-2xl font-bold">{task.ticker}</CardTitle>
                <p className="text-sm text-muted-foreground mt-1">
                  {task.date && task.date.trim() && !isNaN(new Date(task.date).getTime())
                    ? formatDateTime(new Date(task.date))
                    : '未知日期'}
                </p>
              </div>
            </div>
            <Badge
              variant={statusConfig.variant}
              className={`flex items-center space-x-1 ${statusConfig.animate ? 'animate-pulse' : ''}`}
            >
              <StatusIcon className="h-3 w-3" />
              <span>{statusConfig.label}</span>
            </Badge>
          </div>
        </CardHeader>

        <CardContent className="space-y-6">
          {/* 进度条 */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-sm text-muted-foreground">整体进度</span>
              <span className="text-sm font-medium text-foreground">{task.progress}%</span>
            </div>
            <Progress value={task.progress} className="h-3" />
            {task.currentAgent && task.status === 'running' && (
              <p className="text-xs text-muted-foreground">
                当前执行: {task.currentAgent}
              </p>
            )}
          </div>

          {/* 当前阶段 */}
          {task.status === 'running' && (
            <div className="p-4 rounded-lg bg-blue-500/10 border border-blue-500/20">
              <h4 className="text-sm font-medium text-blue-400 mb-1">
                当前阶段: {stageInfo.name}
              </h4>
              <p className="text-xs text-muted-foreground">{stageInfo.description}</p>
            </div>
          )}

          {/* 任务摘要 */}
          <div>
            <h4 className="text-sm font-medium text-foreground/80 mb-2">任务摘要</h4>
            <p className="text-sm text-muted-foreground">{task.summary}</p>
          </div>

          {/* 推荐建议（任务完成后显示） */}
          {task.status === 'success' && task.recommendation && (
            <div className="p-4 rounded-lg bg-green-500/10 border border-green-500/20">
              <h4 className="text-sm font-medium text-green-400 mb-2 flex items-center gap-2">
                <CheckCircle className="h-4 w-4" />
                最终推荐建议
              </h4>
              <p className="text-sm text-foreground">{task.recommendation}</p>
            </div>
          )}

          {/* 风险等级和置信度（任务完成后显示） */}
          {task.status === 'success' && (task.risk_level || task.confidence_score) && (
            <div className="grid grid-cols-2 gap-4">
              {task.risk_level && (
                <div className="p-3 rounded-lg bg-amber-500/10 border border-amber-500/20">
                  <div className="flex items-center gap-2 mb-1">
                    <AlertTriangle className="h-4 w-4 text-amber-400" />
                    <span className="text-xs text-amber-400">风险等级</span>
                  </div>
                  <p className="text-sm font-medium text-foreground">{task.risk_level}</p>
                </div>
              )}
              {task.confidence_score !== undefined && (
                <div className="p-3 rounded-lg bg-blue-500/10 border border-blue-500/20">
                  <div className="flex items-center gap-2 mb-1">
                    <Activity className="h-4 w-4 text-blue-400" />
                    <span className="text-xs text-blue-400">置信度</span>
                  </div>
                  <p className="text-sm font-medium text-foreground">{(task.confidence_score * 100).toFixed(0)}%</p>
                </div>
              )}
            </div>
          )}
        </CardContent>
      </Card>

      {/* 任务详情 */}
      <Card className="glass-card">
        <CardHeader>
          <CardTitle className="text-lg">任务详情</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          {/* 分析师团队 */}
          <div className="space-y-2">
            <div className="flex items-center space-x-2 text-sm text-muted-foreground">
              <Activity className="h-4 w-4" />
              <span>分析师团队</span>
            </div>
            <p className="text-sm text-foreground">{getAnalystsText(task.config.analysts)}</p>
          </div>

          {/* 研究深度 */}
          <div className="space-y-2">
            <div className="flex items-center space-x-2 text-sm text-muted-foreground">
              <Activity className="h-4 w-4" />
              <span>研究深度</span>
            </div>
            <p className="text-sm text-foreground">{task.config.researchDepth} 级</p>
          </div>

          {/* LLM 提供商 */}
          <div className="space-y-2">
            <div className="flex items-center space-x-2 text-sm text-muted-foreground">
              <Activity className="h-4 w-4" />
              <span>LLM 提供商</span>
            </div>
            <p className="text-sm text-foreground">{task.config.llmProvider}</p>
          </div>

          {/* 预估成本 */}
          {task.config.estimatedCost && (
            <div className="space-y-2">
              <div className="flex items-center space-x-2 text-sm text-muted-foreground">
                <DollarSign className="h-4 w-4" />
                <span>预估成本</span>
              </div>
              <p className="text-sm text-foreground font-mono">
                ${task.config.estimatedCost.toFixed(2)}
              </p>
            </div>
          )}

          {/* 时间信息 */}
          <div className="space-y-3 pt-4 border-t border-[var(--glass-border)]">
            <div className="space-y-2 text-xs">
              <div className="flex items-center justify-between">
                <span className="text-muted-foreground">创建时间:</span>
                <span className="text-muted-foreground/80">{formatDateTime(new Date(task.createdAt))}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-muted-foreground">开始时间:</span>
                <span className="text-muted-foreground/80">{task.startedAt ? formatDateTime(new Date(task.startedAt)) : '-'}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-muted-foreground">预计完成:</span>
                <span className="text-muted-foreground/80">
                  {task.startedAt
                    ? formatDateTime(new Date(new Date(task.startedAt).getTime() + 30 * 60 * 1000))
                    : '-'}
                </span>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
