import { AnalysisStatus } from "@/types/analysis";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { Filter } from "lucide-react";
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
  { status: "all" as const, label: "全部", key: "total" },
  { status: "pending" as const, label: "等待中", key: "pending" },
  { status: "running" as const, label: "运行中", key: "running" },
  { status: "success" as const, label: "已完成", key: "success" },
  { status: "failed" as const, label: "已失败", key: "failed" },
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
    <Card className="glass-card">
      <CardContent className="p-6 space-y-4">
        {/* 标题区 */}
        <div className="flex items-center space-x-2 text-sm text-muted-foreground">
          <Filter className="h-4 w-4" />
          <span>筛选任务</span>
        </div>

        {/* 按钮组 */}
        <div className="flex flex-wrap gap-2">
          {filterOptions.map((option) => {
            const count = getCount(option.key);
            const isSelected = selectedStatus === option.status;

            return (
              <Button
                key={option.status}
                variant={isSelected ? "default" : "ghost"}
                size="sm"
                onClick={() => onStatusChange(option.status)}
                className={cn(
                  "transition-all duration-200",
                  isSelected
                    ? "bg-blue-500/20 text-blue-400 border border-blue-500/30 shadow-lg shadow-blue-500/10"
                    : "bg-[var(--glass-bg)] border border-[var(--glass-border)] text-foreground hover:bg-[var(--glass-hover)] hover:border-blue-500/20",
                )}
              >
                <span className="relative z-10">{option.label}</span>
                <label className="ml-2 bg-[var(--glass-bg)] text-foreground">
                  {count}
                </label>
              </Button>
            );
          })}
        </div>
      </CardContent>
    </Card>
  );
}
