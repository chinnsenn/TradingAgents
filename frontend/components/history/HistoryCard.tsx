'use client'

import { useState } from 'react'
import React from 'react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { HistoryRecord } from '@/types/analysis'
import { formatDateTime } from '@/lib/utils'
import {
  CheckCircle,
  XCircle,
  TrendingUp,
  ChevronDown,
  ChevronUp,
  FileText,
  Eye,
} from 'lucide-react'
import { cn } from '@/lib/utils'

interface HistoryCardProps {
  record: HistoryRecord
}

// 分析师映射表
const ANALYST_MAP: Record<string, string> = {
  market: '市场',
  social: '社交',
  news: '新闻',
  fundamentals: '基本面',
}

function HistoryCardComponent({ record }: HistoryCardProps) {
  const [expanded, setExpanded] = useState(false)

  const getAnalystsText = (analysts: string[]) => {
    return analysts.map(a => ANALYST_MAP[a] || a).join(', ')
  }

  const hasReports = record.reports && Object.keys(record.reports).length > 0

  return (
    <Card className="glass-card hover-card transition-all duration-200">
      <CardHeader className="pb-3">
        <div className="flex items-start justify-between">
          <div className="flex items-center space-x-3">
            <div className="p-2 rounded-lg bg-blue-500/10">
              <TrendingUp className="h-5 w-5 text-blue-400" />
            </div>
            <div>
              <CardTitle className="text-xl font-bold">{record.ticker}</CardTitle>
              <p className="text-sm text-muted-foreground mt-1">
                {formatDateTime(new Date(record.created_at))}
              </p>
            </div>
          </div>
          <Badge
            variant={record.status === 'success' ? 'success' : 'error'}
            className="flex items-center space-x-1"
          >
            {record.status === 'success' ? (
              <CheckCircle className="h-4 w-4 text-green-400" />
            ) : (
              <XCircle className="h-4 w-4 text-red-400" />
            )}
            <span>{record.status === 'success' ? '成功' : '失败'}</span>
          </Badge>
        </div>
      </CardHeader>

      <CardContent className="space-y-4">
        {/* 任务ID */}
        <div className="text-xs text-muted-foreground/70 font-mono">
          任务ID: {record.task_id}
        </div>

        {/* 摘要 */}
        <div className="space-y-2">
          <h4 className="text-sm font-medium text-foreground/80">分析摘要</h4>
          <p className={cn(
            'text-sm text-muted-foreground',
            !expanded && 'line-clamp-2'
          )}>
            {record.summary}
          </p>
          {record.summary.length > 100 && (
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setExpanded(!expanded)}
              className="h-auto p-0 text-blue-400 hover:text-blue-300"
            >
              {expanded ? (
                <>
                  收起 <ChevronUp className="h-3 w-3 ml-1" />
                </>
              ) : (
                <>
                  展开 <ChevronDown className="h-3 w-3 ml-1" />
                </>
              )}
            </Button>
          )}
        </div>

        {/* 最终决策 */}
        {record.recommendation && (
          <div className="p-3 rounded-lg bg-green-500/10 border border-green-500/20">
            <h4 className="text-sm font-medium text-green-400 mb-1">最终决策</h4>
            <p className="text-sm text-foreground">{record.recommendation}</p>
          </div>
        )}

        {/* 分析师信息 */}
        <div className="flex items-center space-x-2 text-sm">
          <span className="text-muted-foreground">分析师:</span>
          <span className="text-foreground">{getAnalystsText(record.analysts)}</span>
        </div>

        {/* 研究深度 */}
        <div className="flex items-center space-x-2 text-sm">
          <span className="text-muted-foreground">研究深度:</span>
          <span className="text-foreground">{record.research_depth} 级</span>
        </div>

        {/* 分析日期 */}
        <div className="flex items-center space-x-2 text-sm">
          <span className="text-muted-foreground">分析日期:</span>
          <span className="text-foreground">{formatDateTime(new Date(record.date))}</span>
        </div>

        {/* 报告链接 */}
        {hasReports && (
          <div className="pt-2 border-t border-[var(--glass-border)]">
            <div className="flex items-center justify-between">
              <div className="flex items-center space-x-2 text-sm text-muted-foreground">
                <FileText className="h-4 w-4" />
                <span>已生成分析报告</span>
              </div>
              <Button variant="outline" size="sm" className="h-8">
                <Eye className="h-3 w-3 mr-1" />
                查看
              </Button>
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  )
}

// 使用 React.memo 优化性能，避免不必要的重渲染
export const HistoryCard = React.memo(HistoryCardComponent, (prevProps, nextProps) => {
  // 只在 record.task_id、record.status、record.summary 或 record.recommendation 变化时重新渲染
  return (
    prevProps.record.task_id === nextProps.record.task_id &&
    prevProps.record.status === nextProps.record.status &&
    prevProps.record.summary === nextProps.record.summary &&
    prevProps.record.recommendation === nextProps.record.recommendation
  )
})

HistoryCard.displayName = 'HistoryCard'
