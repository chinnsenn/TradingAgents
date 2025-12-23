import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Progress } from '@/components/ui/progress'
import { AnalysisProgress } from '@/types/analysis'
import { ANALYSIS_STAGES } from '@/config/constants/analysis'
import { TrendingUp } from 'lucide-react'

interface ProgressChartProps {
  progress: AnalysisProgress[]
}

export function ProgressChart({ progress }: ProgressChartProps) {
  const currentProgress = progress[progress.length - 1]
  const stageInfo = {
    name: currentProgress?.stage || '未知阶段',
    description: currentProgress?.currentAgent || '',
  }

  const stageProgress = (currentProgress?.progress || 0) / 100

  return (
    <Card className="glass-card">
      <CardHeader>
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-2">
            <TrendingUp className="h-5 w-5 text-blue-400" />
            <CardTitle className="text-lg">执行进度</CardTitle>
          </div>
          <span className="text-sm text-muted-foreground">
            {progress.length} 个阶段
          </span>
        </div>
      </CardHeader>

      <CardContent className="space-y-6">
        {/* 当前阶段 */}
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <div>
              <h4 className="text-sm font-medium text-foreground">
                {stageInfo.name}
              </h4>
              <p className="text-xs text-muted-foreground">{stageInfo.description}</p>
            </div>
            <span className="text-2xl font-bold text-blue-400">
              {Math.round(stageProgress * 100)}%
            </span>
          </div>
          <Progress value={stageProgress * 100} className="h-2" />
          {currentProgress && (
            <p className="text-xs text-muted-foreground">
              {currentProgress.agentStatus}
            </p>
          )}
        </div>

        {/* 阶段列表 */}
        <div className="space-y-2">
          <h4 className="text-sm font-medium text-foreground/80">执行阶段</h4>
          <div className="space-y-2">
            {progress.map((p, index) => {
              const stageName = p.stage || '未知阶段'
              const isCompleted = index < progress.length - 1
              const isCurrent = index === progress.length - 1

              return (
                <div
                  key={index}
                  className={`p-3 rounded-lg border transition-all ${
                    isCurrent
                      ? 'bg-blue-500/10 border-blue-500/30'
                      : isCompleted
                      ? 'bg-green-500/5 border-green-500/20'
                      : 'bg-secondary/50 border-border'
                  }`}
                >
                  <div className="flex items-center justify-between mb-1">
                    <span
                      className={`text-sm font-medium ${
                        isCurrent
                          ? 'text-blue-400'
                          : isCompleted
                          ? 'text-green-400'
                          : 'text-muted-foreground'
                      }`}
                    >
                      {stageName}
                    </span>
                    <span className="text-xs text-muted-foreground">{p.progress}%</span>
                  </div>
                  <Progress
                    value={p.progress}
                    className={`h-1 ${
                      isCurrent ? 'opacity-100' : isCompleted ? 'opacity-60' : 'opacity-30'
                    }`}
                  />
                  <p className="text-xs text-muted-foreground mt-1">{p.agentStatus}</p>
                </div>
              )
            })}
          </div>
        </div>
      </CardContent>
    </Card>
  )
}
