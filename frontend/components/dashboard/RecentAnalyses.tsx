"use client";

import Link from "next/link";
import { GlassCard } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { useTasksQuery } from "@/hooks/useAnalysis";
import { DashboardTaskCard, DashboardTaskCardSkeleton } from "./TaskCard";
import { AnalysisTask } from "@/types/analysis";
import { ArrowRight, TrendingUp } from "lucide-react";

// ==================== 统计摘要卡片 - 精简版 ====================

function StatsSummary({
  tasks,
  isLoading,
}: {
  tasks: AnalysisTask[];
  isLoading: boolean;
}) {
  if (isLoading) {
    return <div className="h-20 bg-secondary/20 rounded-lg animate-pulse" />;
  }

  const today = new Date().toDateString();
  const todayTasks = tasks.filter(
    (t) => new Date(t.createdAt).toDateString() === today,
  );
  const completedToday = todayTasks.filter(
    (t) => t.status === "success",
  ).length;

  return (
    <GlassCard className="p-4">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <div className="flex items-center gap-2">
            <span className="text-muted-foreground text-sm">今日分析</span>
            <span className="text-2xl font-bold text-foreground">
              {todayTasks.length}
            </span>
          </div>
          <div className="flex items-center gap-2">
            <span className="text-muted-foreground text-sm">成功率</span>
            <span className="text-2xl font-bold text-green-400">
              {todayTasks.length > 0
                ? Math.round((completedToday / todayTasks.length) * 100)
                : 0}
              %
            </span>
          </div>
        </div>
        <div className="flex items-center gap-2 text-sm text-muted-foreground">
          <TrendingUp className="w-4 h-4 text-green-400" />
          <span>{completedToday} 个已完成</span>
        </div>
      </div>
    </GlassCard>
  );
}

// ==================== 空状态组件 - 精简版 ====================

function EmptyState() {
  return (
    <GlassCard className="p-8 text-center">
      <div className="text-muted-foreground/60 mb-4">暂无分析任务</div>
      <Link href="/">
        <Button variant="glass" size="sm">
          创建分析任务
        </Button>
      </Link>
    </GlassCard>
  );
}

// ==================== 主组件 ====================

export function RecentAnalyses() {
  // 获取最近的任务数据（限制为 5 条）
  const { data, isLoading } = useTasksQuery({
    limit: 5,
  });

  // 提取任务列表
  const recentTasks: AnalysisTask[] = data?.items || [];
  const displayTasks = recentTasks.slice(0, 6); // 网格显示 6 个（2列 x 3行）

  return (
    <div className="max-w-5xl mx-auto space-y-4">
      {/* 标题 */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-lg font-semibold text-foreground">最近分析</h2>
          <p className="text-sm text-muted-foreground">查看最新任务状态</p>
        </div>
        <Link href="/history">
          <Button
            variant="ghost"
            className="text-blue-400 hover:text-blue-300 text-sm"
          >
            查看全部
            <ArrowRight className="h-3 w-3 ml-1" />
          </Button>
        </Link>
      </div>

      {/* 统计概览 */}
      <StatsSummary tasks={recentTasks} isLoading={isLoading} />

      {/* 任务列表 - 网格布局 */}
      {recentTasks.length > 0 ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {displayTasks.map((task) => (
            <DashboardTaskCard key={task.id} task={task} />
          ))}
        </div>
      ) : isLoading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <DashboardTaskCardSkeleton />
          <DashboardTaskCardSkeleton />
          <DashboardTaskCardSkeleton />
          <DashboardTaskCardSkeleton />
          <DashboardTaskCardSkeleton />
          <DashboardTaskCardSkeleton />
        </div>
      ) : (
        <EmptyState />
      )}
    </div>
  );
}
