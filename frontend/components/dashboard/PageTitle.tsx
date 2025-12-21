import { Brain, TrendingUp } from 'lucide-react'
import { GlassCard } from '@/components/ui/card'

export function PageTitle() {
  return (
    <div className="text-center space-y-4">
      <GlassCard className="max-w-4xl mx-auto p-12 relative overflow-hidden">
        {/* 背景装饰 */}
        <div className="absolute inset-0 bg-gradient-to-br from-blue-500/10 via-transparent to-blue-600/10"></div>
        <div className="absolute top-0 left-0 w-full h-px bg-gradient-to-r from-transparent via-white/30 to-transparent"></div>

        {/* 内容 */}
        <div className="relative">
          <div className="flex items-center justify-center space-x-3 mb-4">
            <div className="relative">
              <Brain className="h-12 w-12 text-blue-400" />
              <div className="absolute inset-0 h-12 w-12 bg-blue-400/20 blur-lg rounded-full"></div>
            </div>
            <TrendingUp className="h-10 w-10 text-blue-500" />
          </div>

          <h1 className="text-5xl font-bold text-white mb-4">
            TradingAgents{' '}
            <span className="gradient-text">分析平台</span>
          </h1>

          <p className="text-xl text-white/70 max-w-2xl mx-auto">
            让AI为您的投资决策赋能
          </p>

          <div className="mt-6 flex items-center justify-center space-x-4 text-sm text-white/50">
            <div className="flex items-center space-x-1">
              <div className="w-2 h-2 bg-green-400 rounded-full animate-pulse"></div>
              <span>系统运行正常</span>
            </div>
            <div className="w-1 h-1 bg-white/30 rounded-full"></div>
            <span>已处理 1,247 个分析任务</span>
            <div className="w-1 h-1 bg-white/30 rounded-full"></div>
            <span>平均准确率 89.3%</span>
          </div>
        </div>
      </GlassCard>
    </div>
  )
}
