import { AnalysisStatus } from "@/types/analysis";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

interface QueueFiltersProps {
  selectedStatus: AnalysisStatus | "all";
  onStatusChange: (status: AnalysisStatus | "all") => void;
  stats: {
    total: number;
    pending: number;
    running: number;
    success: number;
    failed: number;
  };
}

const filterOptions = [
  { status: "all" as const, label: "全部", key: "total", color: "default" },
  {
    status: "pending" as const,
    label: "等待中",
    key: "pending",
    color: "warning",
  },
  {
    status: "running" as const,
    label: "运行中",
    key: "running",
    color: "info",
  },
  {
    status: "success" as const,
    label: "已完成",
    key: "success",
    color: "success",
  },
  { status: "failed" as const, label: "已失败", key: "failed", color: "error" },
];

export function QueueFilters({
  selectedStatus,
  onStatusChange,
  stats,
}: QueueFiltersProps) {
  const getCount = (key: string) => {
    if (key === "total") return stats.total;
    return (stats as Record<string, number>)[key] || 0;
  };

  return (
    <div className="glass-card p-4">
      <h3 className="text-sm font-medium text-foreground/80 mb-3">筛选任务</h3>
      <div className="flex flex-wrap gap-2">
        {filterOptions.map((option) => {
          const count = getCount(option.key);
          const isSelected = selectedStatus === option.status;

          return (
            <Button
              key={option.status}
              variant="ghost"
              onClick={() => onStatusChange(option.status)}
              className={cn(
                "relative px-4 py-2 rounded-lg transition-all duration-300 border border-transparent",
                isSelected
                  ? "bg-gradient-to-r from-blue-500/20 to-indigo-500/20 text-blue-400 border-blue-500/30 shadow-lg shadow-blue-500/10"
                  : "bg-[var(--glass-bg)]/50 text-muted-foreground hover:bg-[var(--glass-hover)] hover:border-[var(--glass-border)] hover:text-foreground",
              )}
            >
              <span className="relative z-10">{option.label}</span>
              <Badge
                variant="secondary"
                className="ml-2 bg-[var(--glass-bg)] text-foreground"
              >
                {count}
              </Badge>
            </Button>
          );
        })}
      </div>
    </div>
  );
}
