"use client";

import Link from "next/link";
import { GlassCard } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { AnalysisTask, AnalysisStatus } from "@/types/analysis";
import { cn } from "@/lib/utils";
import {
  TrendingUp,
  TrendingDown,
  Clock,
  CheckCircle,
  XCircle,
  Loader,
  ArrowRight,
} from "lucide-react";

// ==================== 状态类型 ====================

type TaskStatus = AnalysisStatus;

// ==================== 状态配置 ====================

const STATUS_CONFIG: Record<
  TaskStatus,
  { icon: typeof CheckCircle; color: string; bgColor: string; label: string }
> = {
  success: {
    icon: CheckCircle,
    color: "text-green-400",
    bgColor: "bg-green-500/20",
    label: "成功",
  },
  failed: {
    icon: XCircle,
    color: "text-red-400",
    bgColor: "bg-red-500/20",
    label: "失败",
  },
  running: {
    icon: Loader,
    color: "text-blue-400",
    bgColor: "bg-blue-500/20",
    label: "运行中",
  },
  pending: {
    icon: Clock,
    color: "text-yellow-400",
    bgColor: "bg-yellow-500/20",
    label: "等待中",
  },
  cancelled: {
    icon: XCircle,
    color: "text-gray-400",
    bgColor: "bg-gray-500/20",
    label: "已取消",
  },
} as const;

// ==================== 工具函数 ====================

function formatRelativeTime(dateStr: string): string {
  const date = new Date(dateStr);
  const now = new Date();
  const diffMs = now.getTime() - date.getTime();
  const diffSec = Math.floor(diffMs / 1000);
  const diffMin = Math.floor(diffSec / 60);
  const diffHour = Math.floor(diffMin / 60);

  if (diffSec < 60) return "刚刚";
  if (diffMin < 60) return `${diffMin} 分钟前`;
  if (diffHour < 24) return `${diffHour} 小时前`;
  return date.toLocaleDateString("zh-CN");
}

// ==================== 状态指示器组件 ====================

function StatusIndicator({
  status,
  progress,
  currentAgent,
}: {
  status: TaskStatus;
  progress: number;
  currentAgent?: string;
}) {
  const config = STATUS_CONFIG[status] || STATUS_CONFIG.pending;
  const Icon = config.icon;

  return (
    <div className="flex items-center gap-3">
      {/* 状态图标 */}
      <div
        className={cn(
          "relative flex items-center justify-center w-10 h-10 rounded-full",
          config.bgColor,
        )}
      >
        <Icon
          className={cn(
            "w-5 h-5",
            config.color,
            status === "running" && "animate-spin",
          )}
        />
        {/* 运行中脉冲效果 */}
        {status === "running" && (
          <span className="absolute inset-0 rounded-full animate-ping bg-blue-400/20" />
        )}
      </div>

      {/* 进度信息 */}
      {status === "running" && (
        <div className="flex-1 min-w-0">
          <div className="flex items-center justify-between text-xs mb-1">
            <span className="text-muted-foreground">进度</span>
            <span className="text-blue-400 font-mono">{progress}%</span>
          </div>
          <div className="h-1.5 bg-secondary/50 rounded-full overflow-hidden">
            <div
              className="h-full bg-blue-500 animate-pulse transition-all duration-500"
              style={{ width: `${progress}%` }}
            />
          </div>
          {currentAgent && (
            <p className="text-xs text-blue-400/80 mt-1 truncate">
              {currentAgent}
            </p>
          )}
        </div>
      )}

      {/* 成功/失败状态 */}
      {(status === "success" || status === "failed") && (
        <div className="text-sm text-muted-foreground">
          {status === "success" ? "分析完成" : "分析失败"}
        </div>
      )}
    </div>
  );
}

// ==================== 股票代码组件 ====================

function StockCode({ ticker, change }: { ticker: string; change?: number }) {
  const isPositive = change && change > 0;
  const isNegative = change && change < 0;

  return (
    <div className="flex items-center gap-2">
      <div className="w-10 h-10 rounded-lg bg-gradient-to-br from-blue-500/20 to-blue-600/20 flex items-center justify-center border border-blue-500/30">
        <TrendingUp className="w-5 h-5 text-blue-400" />
      </div>
      <div>
        <h3 className="text-2xl font-bold font-mono text-foreground">
          {ticker}
        </h3>
        {change !== undefined && (
          <div
            className={cn(
              "flex items-center gap-1 text-xs font-mono",
              isPositive && "text-green-400",
              isNegative && "text-red-400",
              !isPositive && !isNegative && "text-muted-foreground",
            )}
          >
            {isPositive ? (
              <TrendingUp className="w-3 h-3" />
            ) : isNegative ? (
              <TrendingDown className="w-3 h-3" />
            ) : null}
            <span>
              {isPositive ? "+" : ""}
              {change.toFixed(2)}%
            </span>
          </div>
        )}
      </div>
    </div>
  );
}

// ==================== 主组件 ====================

interface DashboardTaskCardProps {
  task: AnalysisTask;
}

export function DashboardTaskCard({ task }: DashboardTaskCardProps) {
  const status = task.status as TaskStatus;
  const config = STATUS_CONFIG[status] || STATUS_CONFIG.pending;
  const timeStr = formatRelativeTime(task.createdAt);

  return (
    <Link href={`/live/${task.id}`}>
      <GlassCard
        variant="hover"
        className="p-4 group cursor-pointer transition-all duration-300 hover:shadow-lg hover:shadow-blue-500/10"
      >
        {/* 卡片内容 - 横向布局 */}
        <div className="flex items-center gap-4">
          {/* 左侧：股票代码 */}
          <StockCode ticker={task.ticker || "—"} />

          {/* 中间：状态指示器 */}
          <StatusIndicator
            status={status}
            progress={task.progress}
            currentAgent={task.currentAgent}
          />

          {/* 右侧：时间和箭头 */}
          <div className="ml-auto flex items-center gap-3">
            <div className="text-right">
              <p className="text-sm text-muted-foreground">{timeStr}</p>
              <Badge
                variant={
                  status === "success"
                    ? "success"
                    : status === "failed"
                      ? "error"
                      : status === "running"
                        ? "info"
                        : "warning"
                }
                className="text-xs"
              >
                {config.label}
              </Badge>
            </div>
            <div className="w-8 h-8 rounded-full bg-secondary/50 flex items-center justify-center group-hover:bg-blue-500/20 group-hover:translate-x-1 transition-all duration-300">
              <ArrowRight className="w-4 h-4 text-muted-foreground group-hover:text-blue-400" />
            </div>
          </div>
        </div>

        {/* 摘要信息（悬停时显示） */}
        <div className="mt-3 pt-3 border-t border-border/50 opacity-50 group-hover:opacity-100 transition-opacity">
          <p className="text-sm text-muted-foreground truncate">
            {task.summary ||
              `分析配置: ${task.config?.analysts?.length || 0} 位分析师`}
          </p>
        </div>

        {/* 悬停光效 */}
        <div className="absolute inset-0 rounded-xl bg-gradient-to-r from-blue-500/5 to-cyan-500/5 opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none" />
      </GlassCard>
    </Link>
  );
}

// ==================== 骨架屏 ====================

export function DashboardTaskCardSkeleton() {
  return (
    <GlassCard className="p-4">
      <div className="flex items-center gap-4 animate-pulse">
        {/* 股票代码骨架 */}
        <div className="flex items-center gap-2">
          <div className="w-10 h-10 rounded-lg bg-secondary/50" />
          <div>
            <div className="h-7 w-16 bg-secondary/50 rounded" />
            <div className="h-4 w-12 bg-secondary/50 rounded mt-1" />
          </div>
        </div>

        {/* 状态骨架 */}
        <div className="flex-1 max-w-xs">
          <div className="h-4 w-24 bg-secondary/50 rounded mb-2" />
          <div className="h-1.5 w-full bg-secondary/50 rounded" />
        </div>

        {/* 时间骨架 */}
        <div className="text-right">
          <div className="h-4 w-16 bg-secondary/50 rounded" />
          <div className="h-5 w-14 bg-secondary/50 rounded mt-1" />
        </div>
      </div>
    </GlassCard>
  );
}
