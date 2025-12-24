"use client";

import Link from "next/link";
import { GlassCard } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { useTasksQuery } from "@/hooks/useAnalysis";
import { DashboardTaskCard, DashboardTaskCardSkeleton } from "./TaskCard";
import { TaskQueuePanel, TaskQueuePanelSkeleton } from "./TaskQueuePanel";
import { AnalysisTask } from "@/types/analysis";
import { ArrowRight, BarChart3, TrendingUp } from "lucide-react";

// ==================== 标题组件 ====================

function SectionHeader({
  title,
  description,
  href,
  actionText,
}: {
  title: string;
  description: string;
  href?: string;
  actionText?: string;
}) {
  return (
    <div className="flex items-center justify-between">
      <div>
        <h2 className="text-2xl font-bold text-foreground">{title}</h2>
        <p className="text-muted-foreground">{description}</p>
      </div>
      {href && actionText && (
        <Link href={href}>
          <Button variant="ghost" className="text-blue-400 hover:text-blue-300">
            {actionText}
            <ArrowRight className="h-4 w-4 ml-1" />
          </Button>
        </Link>
      )}
    </div>
  );
}

// ==================== 统计摘要卡片 ====================

function StatsSummary({
  tasks,
  isLoading,
}: {
  tasks: AnalysisTask[];
  isLoading: boolean;
}) {
  if (isLoading) {
    return <div className="h-32 bg-secondary/20 rounded-lg animate-pulse" />;
  }

  const today = new Date().toDateString();
  const todayTasks = tasks.filter(
    (t) => new Date(t.createdAt).toDateString() === today,
  );
  const completedToday = todayTasks.filter(
    (t) => t.status === "success",
  ).length;

  return (
    <GlassCard className="p-6 relative overflow-hidden group">
      {/* 背景装饰 */}
      <div className="absolute top-0 right-0 w-48 h-48 bg-gradient-to-bl from-cyan-500/5 to-transparent rounded-full blur-3xl group-hover:from-cyan-500/10 transition-all duration-500" />

      <div className="relative">
        <div className="flex items-center gap-3 mb-4">
          <div className="w-10 h-10 rounded-lg bg-gradient-to-br from-cyan-500/20 to-cyan-600/20 flex items-center justify-center border border-cyan-500/30">
            <BarChart3 className="w-5 h-5 text-cyan-400" />
          </div>
          <div>
            <h3 className="text-lg font-semibold text-foreground">今日统计</h3>
            <p className="text-sm text-muted-foreground">
              {new Date().toLocaleDateString("zh-CN", {
                month: "long",
                day: "numeric",
              })}
            </p>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div className="p-3 rounded-lg bg-muted/30 border border-border/50">
            <div className="text-3xl font-bold text-cyan-400 font-mono">
              {todayTasks.length}
            </div>
            <div className="text-xs text-muted-foreground mt-1">今日分析</div>
          </div>
          <div className="p-3 rounded-lg bg-muted/30 border border-border/50">
            <div className="text-3xl font-bold text-green-400 font-mono">
              {todayTasks.length > 0
                ? Math.round((completedToday / todayTasks.length) * 100)
                : 0}
              %
            </div>
            <div className="text-xs text-muted-foreground mt-1">成功率</div>
          </div>
        </div>

        <div className="mt-4 flex items-center gap-2 text-sm text-muted-foreground">
          <TrendingUp className="w-4 h-4 text-green-400" />
          <span>完成了 {completedToday} 个分析任务</span>
        </div>
      </div>
    </GlassCard>
  );
}

// ==================== 空状态组件 ====================

function EmptyState() {
  return (
    <GlassCard className="p-12 text-center relative overflow-hidden">
      <div className="relative z-10">
        <div className="w-16 h-16 rounded-full bg-gradient-to-br from-blue-500/20 to-blue-600/20 flex items-center justify-center mx-auto mb-4">
          <TrendingUp className="w-8 h-8 text-blue-400" />
        </div>
        <div className="text-muted-foreground/60 text-lg mb-2">
          暂无分析任务
        </div>
        <p className="text-muted-foreground mb-6">开始您的第一次股票分析</p>
        <Link href="/">
          <Button variant="glass" size="lg">
            创建分析任务
          </Button>
        </Link>
      </div>

      {/* 背景装饰 */}
      <div className="absolute inset-0 bg-gradient-to-r from-blue-500/3 via-transparent to-cyan-500/3" />
    </GlassCard>
  );
}

// ==================== 主组件 ====================

export function RecentAnalyses() {
  // 获取最近的任务数据（限制为6条，用于显示更多统计信息）
  const { data, isLoading } = useTasksQuery({
    limit: 6,
  });

  // 提取任务列表
  const recentTasks: AnalysisTask[] = data?.items || [];
  const displayTasks = recentTasks.slice(0, 3); // 只显示前3个

  return (
    <div className="space-y-6">
      {/* 标题 */}
      <SectionHeader
        title="最近分析"
        description="查看您的最新分析任务状态"
        href="/history"
        actionText="查看全部"
      />

      {/* 布局：左侧任务卡片 + 右侧面板 */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* 左侧：任务卡片列表 */}
        <div className="lg:col-span-2 space-y-4">
          {/* 任务卡片 */}
          {recentTasks.length > 0 ? (
            <div className="grid grid-cols-1 gap-4">
              {displayTasks.map((task) => (
                <DashboardTaskCard key={task.id} task={task} />
              ))}
            </div>
          ) : isLoading ? (
            <div className="space-y-4">
              <DashboardTaskCardSkeleton />
              <DashboardTaskCardSkeleton />
              <DashboardTaskCardSkeleton />
            </div>
          ) : (
            <EmptyState />
          )}

          {/* 查看更多 */}
          {recentTasks.length > 3 && (
            <div className="text-center pt-2">
              <Link href="/history">
                <Button variant="ghost" className="text-muted-foreground">
                  查看更多任务
                  <ArrowRight className="w-4 h-4 ml-1" />
                </Button>
              </Link>
            </div>
          )}
        </div>

        {/* 右侧：统计面板 */}
        <div className="space-y-4">
          {/* 任务队列面板 */}
          {isLoading ? (
            <TaskQueuePanelSkeleton />
          ) : (
            <TaskQueuePanel tasks={recentTasks} />
          )}

          {/* 今日统计 */}
          <StatsSummary tasks={recentTasks} isLoading={isLoading} />
        </div>
      </div>
    </div>
  );
}
