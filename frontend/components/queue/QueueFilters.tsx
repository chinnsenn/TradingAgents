import { AnalysisStatus } from '@/types/analysis'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { cn } from '@/lib/utils'

interface QueueFiltersProps {
  selectedStatus: AnalysisStatus | 'all'
  onStatusChange: (status: AnalysisStatus | 'all') => void
  stats: {
    total: number
    pending: number
    running: number
    completed: number
    failed: number
  }
}

const filterOptions = [
  { status: 'all' as const, label: '全部', color: 'default' },
  { status: 'pending' as const, label: '等待中', color: 'warning' },
  { status: 'running' as const, label: '运行中', color: 'info' },
  { status: 'success' as const, label: '已完成', color: 'success' },
  { status: 'failed' as const, label: '已失败', color: 'error' },
]

export function QueueFilters({ selectedStatus, onStatusChange, stats }: QueueFiltersProps) {
  const getCount = (status: string) => {
    if (status === 'all') return stats.total
    return (stats as Record<string, number>)[status] || 0
  }

  return (
    <div className="glass-card p-4">
      <h3 className="text-sm font-medium text-foreground/80 mb-3">筛选任务</h3>
      <div className="flex flex-wrap gap-2">
        {filterOptions.map((option) => {
          const count = getCount(option.status)
          const isSelected = selectedStatus === option.status

          return (
            <Button
              key={option.status}
              variant={isSelected ? 'default' : 'ghost'}
              size="sm"
              onClick={() => onStatusChange(option.status)}
              className={cn(
                'transition-all duration-200',
                isSelected
                  ? 'bg-blue-500/20 text-blue-400 border border-blue-500/30'
                  : 'hover:bg-[var(--glass-hover)]'
              )}
            >
              {option.label}
              <Badge
                variant="secondary"
                className="ml-2 bg-[var(--glass-bg)] text-foreground"
              >
                {count}
              </Badge>
            </Button>
          )
        })}
      </div>
    </div>
  )
}
