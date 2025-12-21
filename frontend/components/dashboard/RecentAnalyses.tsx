import Link from 'next/link'
import { Clock, TrendingUp, CheckCircle, XCircle, Loader, ArrowRight } from 'lucide-react'
import { GlassCard } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'

// 模拟最近分析数据
const recentAnalyses = [
  {
    id: '1',
    ticker: 'AAPL',
    status: 'success' as const,
    summary: '建议买入 $200，目标价 $180',
    time: '10:30:25',
    date: '2025-12-21',
  },
  {
    id: '2',
    ticker: 'MSFT',
    status: 'success' as const,
    summary: '建议持有，科技股上涨趋势',
    time: '09:15:42',
    date: '2025-12-21',
  },
  {
    id: '3',
    ticker: 'TSLA',
    status: 'running' as const,
    summary: '分析中...',
    time: '08:45:10',
    date: '2025-12-21',
  },
]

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
    default:
      return {
        icon: Clock,
        text: '未知',
        variant: 'secondary' as const,
        color: 'text-white/60',
      }
  }
}

export function RecentAnalyses() {
  return (
    <div className="space-y-6">
      {/* 标题 */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-white">最近分析</h2>
          <p className="text-white/60">查看您的最新分析任务状态</p>
        </div>
        <Link href="/history">
          <Button variant="ghost" className="text-blue-400 hover:text-blue-300">
            查看全部
            <ArrowRight className="h-4 w-4 ml-1" />
          </Button>
        </Link>
      </div>

      {/* 分析记录卡片 */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {recentAnalyses.map((analysis) => {
          const statusInfo = getStatusInfo(analysis.status)

          return (
            <GlassCard
              key={analysis.id}
              variant="hover"
              className="p-6 relative overflow-hidden group cursor-pointer"
            >
              {/* 状态指示器 */}
              <div className="absolute top-4 right-4">
                <div className={`flex items-center space-x-1 ${statusInfo.color}`}>
                  <statusInfo.icon className={`h-4 w-4 ${analysis.status === 'running' ? 'animate-spin' : ''}`} />
                  <span className="text-xs font-medium">{statusInfo.text}</span>
                </div>
              </div>

              {/* 内容 */}
              <div className="space-y-4">
                {/* 股票代码 */}
                <div className="flex items-center space-x-3">
                  <div className="w-12 h-12 rounded-lg bg-gradient-to-br from-blue-500 to-blue-600 flex items-center justify-center">
                    <TrendingUp className="h-6 w-6 text-white" />
                  </div>
                  <div>
                    <h3 className="text-xl font-bold text-white font-mono">{analysis.ticker}</h3>
                    <p className="text-sm text-white/60">{analysis.date} {analysis.time}</p>
                  </div>
                </div>

                {/* 分析摘要 */}
                <div className="space-y-2">
                  <p className="text-sm text-white/80">{analysis.summary}</p>
                </div>

                {/* 状态徽章 */}
                <div className="flex items-center justify-between">
                  <Badge variant={statusInfo.variant} className="text-xs">
                    {statusInfo.text}
                  </Badge>
                  {analysis.status === 'running' && (
                    <div className="text-xs text-blue-400">
                      进行中...
                    </div>
                  )}
                </div>
              </div>

              {/* 悬停效果 */}
              <div className="absolute inset-0 bg-gradient-to-r from-blue-500/5 to-blue-600/5 opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none"></div>
            </GlassCard>
          )
        })}
      </div>

      {/* 任务队列快捷入口 */}
      <GlassCard className="p-6">
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-4">
            <div className="w-12 h-12 rounded-lg bg-gradient-to-br from-purple-500 to-purple-600 flex items-center justify-center">
              <Clock className="h-6 w-6 text-white" />
            </div>
            <div>
              <h3 className="text-lg font-semibold text-white">任务队列</h3>
              <p className="text-sm text-white/60">查看和管理所有分析任务</p>
            </div>
          </div>
          <div className="flex items-center space-x-4">
            {/* 运行中的任务数 */}
            <div className="text-center">
              <div className="text-2xl font-bold text-blue-400">3</div>
              <div className="text-xs text-white/60">运行中</div>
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
