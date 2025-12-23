import Link from 'next/link'
import { Clock, TrendingUp, CheckCircle, XCircle, Loader, ArrowRight } from 'lucide-react'
import { GlassCard } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { useTasksQuery } from '@/hooks/useAnalysis'

const getStatusInfo = (status: string) => {
  switch (status) {
    case 'success':
      return {
        icon: CheckCircle,
        text: '成功',
        variant: 'success' as const,
        color: 'text-green-400',
      }
    case 'failed':
      return {
        icon: XCircle,
        text: '失败',
        variant: 'error' as const,
        color: 'text-red-400',
      }
    case 'running':
      return {
        icon: Loader,
        text: '运行中',
        variant: 'info' as const,
        color: 'text-blue-400 pulse-blue',
      }
    case 'pending':
      return {
        icon: Clock,
        text: '等待中',
        variant: 'warning' as const,
        color: 'text-yellow-400',
      }
    default:
      return {
        icon: Clock,
        text: '未知',
        variant: 'secondary' as const,
        color: 'text-muted-foreground',
      }
  }
}

export function RecentAnalyses() {
  // 获取最近的任务数据（限制为3条）
  const { data, isLoading } = useTasksQuery({
    limit: 3,
  })

  // 提取任务列表
  const recentTasks = data?.items || []
  return (
    <div className="space-y-6">
      {/* 标题 */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-foreground">最近分析</h2>
          <p className="text-muted-foreground">查看您的最新分析任务状态</p>
        </div>
        <Link href="/history">
          <Button variant="ghost" className="text-blue-400 hover:text-blue-300">
            查看全部
            <ArrowRight className="h-4 w-4 ml-1" />
          </Button>
        </Link>
      </div>

      {/* 分析记录卡片 */}
      {isLoading ? (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {[...Array(3)].map((_, i) => (
            <GlassCard key={i} variant="hover" className="p-6">
              <div className="animate-pulse space-y-4">
                <div className="h-4 bg-secondary/50 rounded w-3/4"></div>
                <div className="h-8 bg-secondary/50 rounded"></div>
                <div className="h-4 bg-secondary/50 rounded w-1/2"></div>
              </div>
            </GlassCard>
          ))}
        </div>
      ) : recentTasks.length > 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {recentTasks.map((task) => {
            const statusInfo = getStatusInfo(task.status)
            const createdAt = new Date(task.createdAt)
            const timeStr = createdAt.toLocaleTimeString('zh-CN', { hour12: false })
            const dateStr = createdAt.toLocaleDateString('zh-CN')

            return (
              <Link key={task.id} href={`/live/${task.id}`}>
                <GlassCard
                  variant="hover"
                  className="p-6 relative overflow-hidden group cursor-pointer"
                >
                  {/* 状态指示器 */}
                  <div className="absolute top-4 right-4">
                    <div className={`flex items-center space-x-1 ${statusInfo.color}`}>
                      <statusInfo.icon className={`h-4 w-4 ${task.status === 'running' ? 'animate-spin' : ''}`} />
                      <span className="text-xs font-medium">{statusInfo.text}</span>
                    </div>
                  </div>

                  {/* 内容 */}
                  <div className="space-y-4">
                    {/* 股票代码 */}
                    <div className="flex items-center space-x-3">
                      <div className="w-12 h-12 rounded-lg bg-gradient-to-br from-blue-500 to-blue-600 flex items-center justify-center">
                        <TrendingUp className="h-6 w-6 text-primary-foreground" />
                      </div>
                      <div>
                        <h3 className="text-xl font-bold text-foreground font-mono">{task.ticker}</h3>
                        <p className="text-sm text-muted-foreground">{dateStr} {timeStr}</p>
                      </div>
                    </div>

                    {/* 分析摘要 */}
                    <div className="space-y-2">
                      <p className="text-sm text-muted-foreground">
                        {task.summary || `分析${task.config?.analysts?.length || 0}位分析师配置`}
                      </p>
                    </div>

                    {/* 进度条（仅运行中显示） */}
                    {task.status === 'running' && task.progress > 0 && (
                      <div className="space-y-1">
                        <div className="flex items-center justify-between text-xs">
                          <span className="text-muted-foreground">进度</span>
                          <span className="text-blue-400">{task.progress}%</span>
                        </div>
                        <div className="h-1 bg-secondary/50 rounded-full overflow-hidden">
                          <div
                            className="h-full bg-blue-500 transition-all duration-300"
                            style={{ width: `${task.progress}%` }}
                          />
                        </div>
                      </div>
                    )}

                    {/* 状态徽章 */}
                    <div className="flex items-center justify-between">
                      <Badge variant={statusInfo.variant} className="text-xs">
                        {statusInfo.text}
                      </Badge>
                      {task.status === 'running' && task.currentAgent && (
                        <div className="text-xs text-blue-400">
                          {task.currentAgent}
                        </div>
                      )}
                    </div>
                  </div>

                  {/* 悬停效果 */}
                  <div className="absolute inset-0 bg-gradient-to-r from-blue-500/5 to-blue-600/5 opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none"></div>
                </GlassCard>
              </Link>
            )
          })}
        </div>
      ) : (
        <GlassCard className="p-12 text-center">
          <div className="text-muted-foreground/40 text-lg mb-2">暂无分析任务</div>
          <p className="text-muted-foreground mb-4">开始您的第一次股票分析</p>
          <Link href="/">
            <Button variant="glass">创建分析任务</Button>
          </Link>
        </GlassCard>
      )}

      {/* 任务队列快捷入口 */}
      <GlassCard className="p-6">
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-4">
            <div className="w-12 h-12 rounded-lg bg-gradient-to-br from-purple-500 to-purple-600 flex items-center justify-center">
              <Clock className="h-6 w-6 text-primary-foreground" />
            </div>
            <div>
              <h3 className="text-lg font-semibold text-foreground">任务队列</h3>
              <p className="text-sm text-muted-foreground">查看和管理所有分析任务</p>
            </div>
          </div>
          <div className="flex items-center space-x-4">
            {/* 运行中的任务数 */}
            <div className="text-center">
              <div className="text-2xl font-bold text-blue-400">
                {data?.items?.filter(t => t.status === 'running').length || 0}
              </div>
              <div className="text-xs text-muted-foreground">运行中</div>
            </div>
            <Link href="/queue">
              <Button variant="glass" className="relative overflow-hidden group">
                <span className="relative z-10 flex items-center space-x-2">
                  <span>查看队列</span>
                  <ArrowRight className="h-4 w-4 group-hover:translate-x-1 transition-transform" />
                </span>
                <div className="absolute inset-0 bg-gradient-to-r from-purple-500/20 to-purple-600/20 opacity-0 group-hover:opacity-100 transition-opacity"></div>
              </Button>
            </Link>
          </div>
        </div>
      </GlassCard>
    </div>
  )
}
