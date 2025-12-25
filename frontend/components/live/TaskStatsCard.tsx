"use client";

import { useState, useEffect, useMemo } from "react";
import { cn } from "@/lib/utils";
import type { TaskStats } from "@/types/analysis";
import { Clock, DollarSign, Calendar, Timer } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

interface TaskStatsCardProps {
  stats: TaskStats;
  className?: string;
}

export function TaskStatsCard({ stats, className }: TaskStatsCardProps) {
  // 使用 state 存储当前时间，避免 useMemo 中调用 Date.now()
  const [now, setNow] = useState<number>(Date.now());

  useEffect(() => {
    // 每秒更新一次时间，实现实时耗时显示
    const interval = setInterval(() => {
      setNow(Date.now());
    }, 1000);
    return () => clearInterval(interval);
  }, []);

  const duration = useMemo(() => {
    if (!stats.startedAt) return "等待开始";
    const startTime = new Date(stats.startedAt).getTime();
    const endTime = stats.completedAt
      ? new Date(stats.completedAt).getTime()
      : now;
    const diff = endTime - startTime;

    if (diff < 0) return "--";

    const seconds = Math.floor(diff / 1000);
    const minutes = Math.floor(seconds / 60);
    const hours = Math.floor(minutes / 60);

    if (hours > 0) return `${hours}h ${minutes % 60}m`;
    if (minutes > 0) return `${minutes}m ${seconds % 60}s`;
    return `${seconds}s`;
  }, [stats.startedAt, stats.completedAt, now]);

  const formatTime = (time?: string): string => {
    if (!time) return "--";
    try {
      const date = new Date(time);
      return date.toLocaleString("zh-CN", {
        month: "2-digit",
        day: "2-digit",
        hour: "2-digit",
        minute: "2-digit",
      });
    } catch {
      return "--";
    }
  };

  return (
    <Card className={cn("glass-card", className)}>
      <CardHeader className="pb-3">
        <CardTitle className="text-sm font-medium flex items-center gap-2">
          <Timer className="h-4 w-4" />
          任务统计
        </CardTitle>
      </CardHeader>
      <CardContent className="grid grid-cols-2 gap-3">
        {/* 开始时间 */}
        <div className="flex items-start gap-2 p-2 rounded-lg bg-secondary/20">
          <Calendar className="h-4 w-4 text-muted-foreground mt-0.5" />
          <div>
            <p className="text-[10px] text-muted-foreground">开始时间</p>
            <p className="text-xs font-medium">{formatTime(stats.startedAt)}</p>
          </div>
        </div>

        {/* 完成时间 */}
        <div className="flex items-start gap-2 p-2 rounded-lg bg-secondary/20">
          <Calendar className="h-4 w-4 text-muted-foreground mt-0.5" />
          <div>
            <p className="text-[10px] text-muted-foreground">完成时间</p>
            <p className="text-xs font-medium">
              {formatTime(stats.completedAt)}
            </p>
          </div>
        </div>

        {/* 总耗时 */}
        <div className="flex items-start gap-2 p-2 rounded-lg bg-secondary/20">
          <Clock className="h-4 w-4 text-muted-foreground mt-0.5" />
          <div>
            <p className="text-[10px] text-muted-foreground">总耗时</p>
            <p className="text-xs font-medium">{duration}</p>
          </div>
        </div>

        {/* 预估成本 */}
        <div className="flex items-start gap-2 p-2 rounded-lg bg-secondary/20">
          <DollarSign className="h-4 w-4 text-muted-foreground mt-0.5" />
          <div>
            <p className="text-[10px] text-muted-foreground">预估成本</p>
            <p className="text-xs font-medium">
              {stats.estimatedCost
                ? `$${stats.estimatedCost.toFixed(2)}`
                : "--"}
            </p>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
