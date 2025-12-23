'use client'

import { useState } from 'react'
import { Card, CardContent } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Search, Filter } from 'lucide-react'
import { cn } from '@/lib/utils'

interface HistoryFiltersProps {
  onSearch: (query: string) => void
  onStatusFilter: (status: 'all' | 'success' | 'failed') => void
  currentStatus: 'all' | 'success' | 'failed'
  stats: {
    total: number
    success: number
    failed: number
    avgResearchDepth: number
  }
}

export function HistoryFilters({ onSearch, onStatusFilter, currentStatus, stats }: HistoryFiltersProps) {
  const [searchQuery, setSearchQuery] = useState('')

  const handleSearchChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value
    setSearchQuery(value)
    onSearch(value)
  }

  const filterOptions = [
    { status: 'all' as const, label: '全部', count: stats.total },
    { status: 'success' as const, label: '成功', count: stats.success },
    { status: 'failed' as const, label: '失败', count: stats.failed },
  ]

  return (
    <Card className="glass-card">
      <CardContent className="p-6 space-y-4">
        {/* 搜索框 */}
        <div className="relative">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground/40" />
          <Input
            type="text"
            placeholder="搜索股票代码、分析师类型或摘要..."
            value={searchQuery}
            onChange={handleSearchChange}
            className="pl-10 glass-input"
          />
        </div>

        {/* 状态筛选 */}
        <div className="space-y-2">
          <div className="flex items-center space-x-2 text-sm text-muted-foreground">
            <Filter className="h-4 w-4" />
            <span>筛选条件</span>
          </div>
          <div className="flex flex-wrap gap-2">
            {filterOptions.map((option) => (
              <Button
                key={option.status}
                variant={currentStatus === option.status ? 'default' : 'ghost'}
                size="sm"
                onClick={() => onStatusFilter(option.status)}
                className={cn(
                  'transition-all duration-200',
                  currentStatus === option.status
                    ? 'bg-blue-500/20 text-blue-400 border border-blue-500/30'
                    : 'hover:bg-[var(--glass-hover)]'
                )}
              >
                {option.label}
                <Badge variant="secondary" className="ml-2 bg-[var(--glass-bg)] text-foreground">
                  {option.count}
                </Badge>
              </Button>
            ))}
          </div>
        </div>

        {/* 统计信息 */}
        <div className="pt-4 border-t border-[var(--glass-border)]">
          <div className="grid grid-cols-2 gap-4 text-sm">
            <div>
              <span className="text-muted-foreground">平均研究深度:</span>
              <span className="ml-2 text-foreground font-mono">
                {stats.avgResearchDepth.toFixed(1)} 级
              </span>
            </div>
            <div>
              <span className="text-muted-foreground">成功率:</span>
              <span className="ml-2 text-foreground font-mono">
                {((stats.success / stats.total) * 100).toFixed(1)}%
              </span>
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  )
}
