"use client";

import Link from "next/link";
import { GlassCard } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { AnalysisTask } from "@/types/analysis";
import { cn } from "@/lib/utils";
import {
  Clock,
  CheckCircle,
  Loader,
  ArrowRight,
  Activity,
  Zap,
} from "lucide-react";

// ==================== 统计数字卡片 ====================

interface StatCardProps {
  value: number;
  label: string;
  icon: typeof Clock;
  color: string;
  bgColor: string;
}

function StatCard({ value, label, icon: Icon, color, bgColor }: StatCardProps) {
  return (
    <div className="flex items-center gap-3 p-3 rounded-lg bg-muted/30 border border-border/50">
      <div
        className={cn(
          "w-10 h-10 rounded-lg flex items-center justify-center",
          bgColor,
        )}
      >
        <Icon className={cn("w-5 h-5", color)} />
      </div>
      <div>
        <div className={cn("text-2xl font-bold font-mono", color)}>{value}</div>
        <div className="text-xs text-muted-foreground">{label}</div>
      </div>
    </div>
  );
}

// ==================== 主组件 ====================

interface TaskQueuePanelProps {
  tasks: AnalysisTask[];
  isLoading?: boolean;
}

export function TaskQueuePanel({ tasks, isLoading }: TaskQueuePanelProps) {
  if (isLoading) {
    return <TaskQueuePanelSkeleton />;
  }

  const runningCount = tasks.filter((t) => t.status === "running").length;
  const pendingCount = tasks.filter((t) => t.status === "pending").length;
  const completedCount = tasks.filter((t) => t.status === "success").length;
  const failedCount = tasks.filter((t) => t.status === "failed").length;

  const totalCount = tasks.length;
  const activeCount = runningCount + pendingCount;

  return (
    <GlassCard className="p-6 relative overflow-hidden">
      {/* 背景装饰 */}
      <div className="absolute top-0 right-0 w-64 h-64 bg-gradient-to-bl from-purple-500/5 to-transparent rounded-full blur-3xl" />

      <div className="relative">
        {/* 标题区域 */}
        <div className="flex items-center justify-between mb-6">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg bg-gradient-to-br from-purple-500/20 to-purple-600/20 flex items-center justify-center border border-purple-500/30">
              <Activity className="w-5 h-5 text-purple-400" />
            </div>
            <div>
              <h3 className="text-lg font-semibold text-foreground">
                任务队列
              </h3>
              <p className="text-sm text-muted-foreground">实时任务状态概览</p>
            </div>
          </div>
          <Link href="/queue">
            <Button
              variant="ghost"
              className="text-purple-400 hover:text-purple-300"
            >
              管理
              <ArrowRight className="w-4 h-4 ml-1" />
            </Button>
          </Link>
        </div>

        {/* 统计数字 */}
        <div className="grid grid-cols-3 gap-3 mb-6">
          <StatCard
            value={runningCount}
            label="运行中"
            icon={Loader}
            color="text-blue-400"
            bgColor="bg-blue-500/20"
          />
          <StatCard
            value={pendingCount}
            label="等待中"
            icon={Clock}
            color="text-yellow-400"
            bgColor="bg-yellow-500/20"
          />
          <StatCard
            value={completedCount}
            label="已完成"
            icon={CheckCircle}
            color="text-green-400"
            bgColor="bg-green-500/20"
          />
        </div>

        {/* 进度条 */}
        <div className="space-y-2">
          <div className="flex items-center justify-between text-sm">
            <span className="text-muted-foreground">队列进度</span>
            <span className="text-muted-foreground">
              {totalCount > 0
                ? `${Math.round(((totalCount - activeCount) / totalCount) * 100)}%`
                : "0%"}
            </span>
          </div>
          <div className="h-2 bg-secondary/50 rounded-full overflow-hidden flex">
            {/* 运行中 */}
            {totalCount > 0 && (
              <div
                className="h-full bg-blue-500 transition-all duration-500"
                style={{ width: `${(runningCount / totalCount) * 100}%` }}
              />
            )}
            {/* 等待中 */}
            {totalCount > 0 && (
              <div
                className="h-full bg-yellow-500 transition-all duration-500"
                style={{ width: `${(pendingCount / totalCount) * 100}%` }}
              />
            )}
            {/* 已完成 */}
            {totalCount > 0 && (
              <div
                className="h-full bg-green-500 transition-all duration-500"
                style={{ width: `${(completedCount / totalCount) * 100}%` }}
              />
            )}
            {/* 失败 */}
            {totalCount > 0 && failedCount > 0 && (
              <div
                className="h-full bg-red-500 transition-all duration-500"
                style={{ width: `${(failedCount / totalCount) * 100}%` }}
              />
            )}
          </div>
        </div>

        {/* 快速统计 */}
        <div className="mt-4 pt-4 border-t border-border/50 flex items-center justify-between">
          <div className="flex items-center gap-4 text-sm text-muted-foreground">
            <div className="flex items-center gap-1.5">
              <Zap className="w-4 h-4 text-purple-400" />
              <span>活跃任务: {activeCount}</span>
            </div>
            <div className="flex items-center gap-1.5">
              <CheckCircle className="w-4 h-4 text-green-400" />
              <span>
                成功率:{" "}
                {totalCount > 0
                  ? Math.round((completedCount / totalCount) * 100)
                  : 0}
                %
              </span>
            </div>
          </div>
        </div>
      </div>
    </GlassCard>
  );
}

// ==================== 骨架屏 ====================

export function TaskQueuePanelSkeleton() {
  return (
    <GlassCard className="p-6">
      <div className="animate-pulse space-y-6">
        {/* 标题 */}
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-lg bg-secondary/50" />
          <div>
            <div className="h-5 w-24 bg-secondary/50 rounded" />
            <div className="h-4 w-32 bg-secondary/50 rounded mt-1" />
          </div>
        </div>

        {/* 统计数字 */}
        <div className="grid grid-cols-3 gap-3">
          {[1, 2, 3].map((i) => (
            <div key={i} className="p-3 rounded-lg bg-secondary/30">
              <div className="h-7 w-12 bg-secondary/50 rounded" />
              <div className="h-3 w-16 bg-secondary/50 rounded mt-1" />
            </div>
          ))}
        </div>

        {/* 进度条 */}
        <div className="space-y-2">
          <div className="flex justify-between">
            <div className="h-4 w-16 bg-secondary/50 rounded" />
            <div className="h-4 w-8 bg-secondary/50 rounded" />
          </div>
          <div className="h-2 bg-secondary/50 rounded-full" />
        </div>
      </div>
    </GlassCard>
  );
}
