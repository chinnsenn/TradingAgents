"use client";

import { MainLayout } from "@/components/layout/MainLayout";
import { useState, useMemo } from "react";
import { Loader2, RefreshCw } from "lucide-react";
import { QueueStats } from "@/components/queue/QueueStats";
import { TaskCard } from "@/components/queue/TaskCard";
import { QueueFilters } from "@/components/queue/QueueFilters";
import { Button } from "@/components/ui/button";
import { useTasksQuery } from "@/hooks/useAnalysis";
import { AnalysisStatus } from "@/types/analysis";

export default function QueuePage() {
  // 筛选器状态
  const [selectedStatus, setSelectedStatus] = useState<AnalysisStatus | "all">(
    "all",
  );

  // 获取任务列表
  const { data, isLoading, isError, error, refetch, isFetching } =
    useTasksQuery({
      status: selectedStatus === "all" ? undefined : selectedStatus,
      limit: 50,
    });

  // 计算统计信息
  const stats = useMemo(() => {
    const serverStats = data?.pagination?.stats;
    if (serverStats) {
      return {
        total: serverStats.total,
        pending: serverStats.pending,
        running: serverStats.running,
        success: serverStats.success,
        failed: serverStats.failed,
      };
    }
    // 回退方案：本地计算（注意：这只反映筛选后的结果）
    const tasks = data?.items || [];
    return {
      total: data?.pagination?.total || tasks.length,
      pending: tasks.filter((t) => t.status === "pending").length,
      running: tasks.filter((t) => t.status === "running").length,
      success: tasks.filter((t) => t.status === "success").length,
      failed: tasks.filter((t) => t.status === "failed").length,
    };
  }, [data]);

  // 按创建时间排序（最新的在前）
  const sortedTasks = useMemo(() => {
    const tasks = data?.items || [];
    return [...tasks].sort(
      (a, b) =>
        new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
    );
  }, [data]);

  return (
    <MainLayout>
      <div className="space-y-8">
        {/* 页面标题 */}
        <div className="flex items-center justify-between">
          <div className="space-y-2">
            <h1 className="text-3xl font-bold gradient-text">任务队列</h1>
            <p className="text-muted-foreground">
              实时监控和管理所有分析任务的执行状态
            </p>
          </div>
          <Button
            variant="glass"
            size="sm"
            onClick={() => refetch()}
            disabled={isFetching}
          >
            {isFetching ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <RefreshCw className="h-4 w-4" />
            )}
            <span className="ml-2">刷新</span>
          </Button>
        </div>

        {/* 统计卡片 */}
        <QueueStats stats={stats} />

        {/* 筛选器 */}
        <QueueFilters
          selectedStatus={selectedStatus}
          onStatusChange={setSelectedStatus}
          stats={stats}
        />

        {/* 任务列表 */}
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-xl font-semibold text-foreground">
              任务列表
              <span className="ml-2 text-sm text-muted-foreground">
                ({sortedTasks.length} 个任务)
              </span>
            </h2>
          </div>

          {/* 加载状态 */}
          {isLoading ? (
            <div className="glass-card p-12 text-center">
              <Loader2 className="h-8 w-8 animate-spin mx-auto text-blue-400 mb-4" />
              <p className="text-muted-foreground">加载中...</p>
            </div>
          ) : isError ? (
            <div className="glass-card p-12 text-center bg-red-500/10 border border-red-500/30">
              <div className="text-red-400 text-lg mb-2">加载失败</div>
              <p className="text-muted-foreground mb-4">
                {(error as Error)?.message || "未知错误"}
              </p>
              <Button variant="glass" size="sm" onClick={() => refetch()}>
                重试
              </Button>
            </div>
          ) : sortedTasks.length === 0 ? (
            <div className="glass-card p-12 text-center">
              <div className="text-muted-foreground/40 text-lg mb-2">
                暂无任务
              </div>
              <p className="text-muted-foreground">
                当前没有符合筛选条件的任务
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              {sortedTasks.map((task) => (
                <TaskCard key={task.id} task={task} />
              ))}
            </div>
          )}
        </div>
      </div>
    </MainLayout>
  );
}
