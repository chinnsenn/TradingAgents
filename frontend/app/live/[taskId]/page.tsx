"use client";

import {
  useState,
  useEffect,
  Suspense,
  lazy,
  useCallback,
  useMemo,
} from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import { useRealtimeTask } from "@/hooks/useRealtimeTask";
import { useDebounce } from "@/hooks/useDebounce";
import type { AnalysisTask } from "@/types/analysis";
import {
  requestNotificationPermission,
  conditionalNotify,
  notifyTaskComplete,
  notifyTaskError,
  notifyTaskStart,
} from "@/lib/notifications";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { ArrowLeft, RefreshCw, Wifi, WifiOff, Loader2 } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";

// 动态导入组件
const TaskOverview = lazy(() =>
  import("@/components/live/TaskOverview").then((module) => ({
    default: module.TaskOverview,
  })),
);
const LogViewer = lazy(() =>
  import("@/components/live/LogViewer").then((module) => ({
    default: module.LogViewer,
  })),
);
const AnalysisResult = lazy(() =>
  import("@/components/live/AnalysisResult").then((module) => ({
    default: module.AnalysisResult,
  })),
);

// 新组件
const AgentProgressGrid = lazy(() =>
  import("@/components/live/AgentProgressGrid").then((module) => ({
    default: module.AgentProgressGrid,
  })),
);
const DebatePanel = lazy(() =>
  import("@/components/live/DebatePanel").then((module) => ({
    default: module.DebatePanel,
  })),
);
const ReportsPanel = lazy(() =>
  import("@/components/live/ReportsPanel").then((module) => ({
    default: module.ReportsPanel,
  })),
);
const MessagesPanel = lazy(() =>
  import("@/components/live/MessagesPanel").then((module) => ({
    default: module.MessagesPanel,
  })),
);
const TaskStatsCard = lazy(() =>
  import("@/components/live/TaskStatsCard").then((module) => ({
    default: module.TaskStatsCard,
  })),
);

// 加载中占位组件
function ComponentSkeleton({ className }: { className?: string }) {
  return (
    <div className={cn("glass-card animate-pulse", className)}>
      <div className="p-6 space-y-4">
        <div className="h-4 bg-secondary/50 rounded w-3/4"></div>
        <div className="h-4 bg-secondary/50 rounded w-1/2"></div>
        <div className="h-32 bg-secondary/30 rounded"></div>
      </div>
    </div>
  );
}

// 简单卡片骨架
function CardSkeleton({ className }: { className?: string }) {
  return (
    <div className={cn("glass-card animate-pulse", className)}>
      <div className="p-4 space-y-3">
        <div className="h-4 bg-secondary/50 rounded w-1/3"></div>
        <div className="h-20 bg-secondary/30 rounded"></div>
      </div>
    </div>
  );
}

export default function LiveTaskPage() {
  const params = useParams();
  const taskId = params.taskId as string;

  const [isRefreshing, setIsRefreshing] = useState(false);
  const [notificationPermission, setNotificationPermission] =
    useState<NotificationPermission>("default");

  // 使用实时任务 Hook（包含新增的详情数据）
  const {
    task,
    logs,
    isConnected,
    error,
    refetch,
    debateData,
    reportsData,
    messagesData,
    isDetailsLoading,
  } = useRealtimeTask({
    taskId,
    enabled: true,
    onTaskComplete: useCallback(
      (completedTask: AnalysisTask) => {
        console.log("✅ 任务完成:", completedTask);
        conditionalNotify("taskComplete", () => {
          notifyTaskComplete(taskId, completedTask.ticker);
        });
      },
      [taskId],
    ),
    onTaskError: useCallback(
      (_: AnalysisTask, errorMsg: string) => {
        console.error("❌ 任务错误:", errorMsg);
        conditionalNotify("taskError", () => {
          notifyTaskError(taskId, "SPY", errorMsg);
        });
      },
      [taskId],
    ),
    onLogUpdate: useCallback(() => {}, []),
  });

  const isValidTask = task && task.id;
  const isTaskComplete =
    task?.status === "success" || task?.status === "failed";

  // 缓存日志 props 避免频繁重渲染
  const logViewerProps = useMemo(() => ({ logs }), [logs.length]);

  // 初始化通知权限
  useEffect(() => {
    requestNotificationPermission().then((permission) => {
      setNotificationPermission(permission);
    });
  }, []);

  // 任务开始时发送通知
  useEffect(() => {
    if (task && task.status === "running") {
      conditionalNotify("taskStart", () => {
        notifyTaskStart(taskId, task.ticker);
      });
    }
  }, [task, taskId]);

  const handleRefresh = useCallback(async () => {
    setIsRefreshing(true);
    try {
      await refetch();
    } catch (err) {
      console.error("刷新失败:", err);
    } finally {
      setIsRefreshing(false);
    }
  }, [refetch]);

  // 防抖刷新：500ms 内只执行一次
  const debouncedRefresh = useDebounce(handleRefresh, 500);

  return (
    <div className="min-h-screen bg-background">
      {/* 顶部导航栏 */}
      <div className="sticky top-0 z-50 border-b bg-background/80 backdrop-blur-lg">
        <div className="container mx-auto px-4 py-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4">
              <Link href="/queue">
                <Button variant="ghost" size="sm" className="glass-button">
                  <ArrowLeft className="h-4 w-4 mr-2" />
                  返回队列
                </Button>
              </Link>
              <div className="flex items-center gap-2">
                <h1 className="text-lg font-bold gradient-text">
                  实时执行视图
                </h1>
                <Badge
                  variant={isConnected ? "success" : "secondary"}
                  className="flex items-center gap-1"
                >
                  {isConnected ? (
                    <>
                      <Wifi className="h-3 w-3" />
                      <span>实时</span>
                    </>
                  ) : (
                    <>
                      <WifiOff className="h-3 w-3" />
                      <span>离线</span>
                    </>
                  )}
                </Badge>
              </div>
              <span className="text-sm text-muted-foreground font-mono">
                {taskId}
              </span>
            </div>
            <div className="flex items-center gap-2">
              {notificationPermission !== "granted" && (
                <span className="text-xs text-amber-500 mr-2">
                  启用通知提醒
                </span>
              )}
              <Button
                variant="outline"
                size="sm"
                onClick={debouncedRefresh}
                disabled={isRefreshing}
                className="glass-button"
              >
                <RefreshCw
                  className={cn("h-4 w-4 mr-2", isRefreshing && "animate-spin")}
                />
                刷新
              </Button>
            </div>
          </div>
        </div>
      </div>

      {/* 主内容区 - 仪表盘布局 */}
      <div className="container mx-auto px-4 py-6">
        {/* 错误提示 */}
        {error && (
          <div className="mb-4 p-4 bg-red-500/10 border border-red-500/20 rounded-lg">
            <p className="text-red-400 text-sm">⚠️ {error}</p>
          </div>
        )}

        {/* 任务不存在提示 */}
        {!isValidTask && !error && (
          <div className="mb-4 p-4 bg-amber-500/10 border border-amber-500/20 rounded-lg">
            <p className="text-amber-400 text-sm">正在加载任务信息...</p>
          </div>
        )}

        {/* 仪表盘网格 */}
        {isValidTask && (
          <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
            {/* 左侧固定区域 - 任务卡片 */}
            <div className="lg:col-span-1 space-y-6">
              <Suspense fallback={<ComponentSkeleton />}>
                <TaskOverview task={task} />
              </Suspense>

              <Suspense fallback={<CardSkeleton />}>
                <TaskStatsCard
                  stats={{
                    startedAt: task?.startedAt,
                    completedAt: task?.completedAt,
                    estimatedCost: task?.config?.estimatedCost,
                  }}
                />
              </Suspense>

              <Suspense fallback={<CardSkeleton />}>
                <div className="glass-card p-4">
                  <h3 className="text-sm font-medium mb-3 flex items-center gap-2">
                    配置信息
                  </h3>
                  <div className="space-y-2 text-sm">
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">分析团队</span>
                      <span>{task.config?.analysts?.join(", ") || "--"}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">研究深度</span>
                      <span>{task.config?.researchDepth || 3}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">LLM 提供商</span>
                      <span>{task.config?.llmProvider || "--"}</span>
                    </div>
                  </div>
                </div>
              </Suspense>
            </div>

            {/* 右侧滚动区域 - 详情内容 */}
            <div className="lg:col-span-3 space-y-6">
              {/* Agent 进度网格 - 实时显示 */}
              <Suspense fallback={<CardSkeleton />}>
                {task.progressDetail?.agent_status ? (
                  <AgentProgressGrid
                    agents={Object.entries(
                      task.progressDetail.agent_status,
                    ).map(([name, status]) => ({
                      name: name as
                        | "Market Analyst"
                        | "Social Analyst"
                        | "News Analyst"
                        | "Fundamentals Analyst"
                        | "Bull Researcher"
                        | "Bear Researcher"
                        | "Research Manager"
                        | "Trader"
                        | "Risky Analyst"
                        | "Neutral Analyst"
                        | "Safe Analyst"
                        | "Portfolio Manager",
                      status: status as
                        | "pending"
                        | "in_progress"
                        | "completed"
                        | "failed",
                      progress:
                        status === "completed"
                          ? 100
                          : status === "in_progress"
                            ? 50
                            : 0,
                    }))}
                  />
                ) : (
                  <Card className="glass-card p-4">
                    <p className="text-sm text-muted-foreground">
                      等待 Agent 启动...
                    </p>
                  </Card>
                )}
              </Suspense>

              {/* 实时日志流 */}
              <Suspense fallback={<CardSkeleton />}>
                <LogViewer {...logViewerProps} />
              </Suspense>

              {/* 任务完成后显示的内容 */}
              {isTaskComplete && (
                <>
                  {/* 辩论过程 */}
                  <Suspense fallback={<CardSkeleton />}>
                    <DebatePanel
                      data={debateData}
                      isLoading={isDetailsLoading}
                    />
                  </Suspense>

                  {/* 分析报告 */}
                  <Suspense fallback={<CardSkeleton />}>
                    <ReportsPanel
                      reports={reportsData?.reports || []}
                      isLoading={isDetailsLoading}
                    />
                  </Suspense>

                  {/* 消息历史 */}
                  <Suspense fallback={<CardSkeleton />}>
                    <MessagesPanel
                      messages={messagesData?.messages || []}
                      isLoading={isDetailsLoading}
                    />
                  </Suspense>

                  {/* 分析结果 */}
                  <Suspense fallback={<ComponentSkeleton />}>
                    <AnalysisResult task={task} />
                  </Suspense>
                </>
              )}

              {/* 任务进行中显示 */}
              {task.status === "running" && (
                <Card className="glass-card p-6 text-center">
                  <Loader2 className="h-8 w-8 animate-spin mx-auto text-primary mb-3" />
                  <p className="text-muted-foreground">
                    任务正在执行中，请稍候...
                  </p>
                  <p className="text-sm text-muted-foreground mt-1">
                    当前进度: {task.progress}%
                  </p>
                </Card>
              )}

              {/* 任务失败显示 */}
              {task.status === "failed" && (
                <Card className="glass-card p-6 text-center border-red-500/30">
                  <p className="text-red-500 text-lg mb-2">任务执行失败</p>
                  <p className="text-muted-foreground">
                    {task.error || "未知错误"}
                  </p>
                </Card>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
