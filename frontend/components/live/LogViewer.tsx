import { useEffect, useRef } from 'react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { AnalysisLog } from '@/types/analysis'
import { formatTime } from '@/lib/utils'
import { LOG_LEVEL_LABELS } from '@/config/constants/analysis'
import { ScrollText } from 'lucide-react'

interface LogViewerProps {
  logs: AnalysisLog[]
}

export function LogViewer({ logs }: LogViewerProps) {
  const scrollRef = useRef<HTMLDivElement>(null)


  const getLevelLabel = (level: string) => {
    // 简单的映射检查
    if (level in LOG_LEVEL_LABELS) {
      return LOG_LEVEL_LABELS[level as keyof typeof LOG_LEVEL_LABELS];
    }
    // 大小写以及其他情况处理
    const lower = level.toLowerCase();
    if (lower in LOG_LEVEL_LABELS) {
      return LOG_LEVEL_LABELS[lower as keyof typeof LOG_LEVEL_LABELS];
    }
    return level;
  };

  // 自动滚动到底部
  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight
    }
  }, [logs])

  return (
    <Card className="glass-card">
      <CardHeader>
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-2">
            <ScrollText className="h-5 w-5 text-blue-400" />
            <CardTitle className="text-lg">实时日志</CardTitle>
          </div>
          <Badge variant="secondary" className="bg-secondary/50">
            {logs.length} 条记录
          </Badge>
        </div>
      </CardHeader>

      <CardContent>
        <div
          ref={scrollRef}
          className="space-y-2 max-h-96 overflow-y-auto pr-2 scrollbar-thin"
        >
          {logs.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-8 text-center text-muted-foreground">
              <ScrollText className="h-8 w-8 mb-2 opacity-50" />
              <p className="text-sm">暂无日志记录</p>
            </div>
          ) : (
            logs.map((log, index) => {
              const levelLabel = getLevelLabel(log.level);
              return (
                <div
                  key={index}
                  className="flex items-start space-x-3 p-3 rounded-lg bg-secondary/30 hover:bg-secondary/50 transition-colors"
                >
                  {/* 时间戳 */}
                  <span className="text-xs text-muted-foreground font-mono whitespace-nowrap mt-0.5">
                    {formatTime(new Date(log.timestamp))}
                  </span>

                  {/* 日志级别 */}
                  <Badge
                    variant="secondary"
                    className="bg-secondary/50 text-muted-foreground border-0 text-xs"
                  >
                    {levelLabel}
                  </Badge>

                  {/* 代理名称 */}
                  <span className="text-xs text-blue-400 font-medium whitespace-nowrap">
                    {log.agent}:
                  </span>

                  {/* 日志内容 */}
                  <div className="flex-1 space-y-1">
                    <p className="text-sm text-foreground">{log.content}</p>
                    {log.tool_call && (
                      <p className="text-xs text-muted-foreground font-mono">
                        → {log.tool_call}()
                      </p>
                    )}
                  </div>
                </div>
              )
            })
          )}
        </div>
      </CardContent>
    </Card>
  )
}
