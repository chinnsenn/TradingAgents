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
import { ArrowLeft, RefreshCw, Wifi, WifiOff, Loader2, FileText, MessageSquare, MessagesSquare, Brain, Gavel } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { ALL_AGENTS } from "@/lib/constants/agents";
import { ErrorBoundary } from "@/components/ErrorBoundary";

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
// Import MarkdownRenderer directly since we need it for the decision tab
import { MarkdownRenderer } from "@/components/ui/MarkdownRenderer";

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
  // Tab state for completed task content
  const [activeResultTab, setActiveResultTab] = useState<"decision" | "reports" | "debate">("decision");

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
    // 🆕 解构新增的状态
    lastMessageTime,
    finalDecision,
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
    onLogUpdate: useCallback(() => { }, []),
  });

  const isValidTask = task && task.id;
  const isTaskComplete =
    task?.status === "success" || task?.status === "failed";

  // 缓存日志 props 避免频繁重渲染
  // 缓存日志 props 避免频繁重渲染
  const logViewerProps = useMemo(() => ({ logs }), [logs]);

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

  // 🆕 格式化时间差
  const formatTimeSince = (timestamp: number) => {
    const diff = Date.now() - timestamp;
    if (diff < 1000) return "刚刚";
    if (diff < 60000) return `${Math.floor(diff / 1000)}秒前`;
    return `${Math.floor(diff / 60000)}分钟前`;
  };

  // 🆕 耗时计算和预估逻辑
  const [elapsedTime, setElapsedTime] = useState(0);

  useEffect(() => {
    if (!task || task.status !== "running") return;

    // 如果有开始时间，用开始时间计算；否则用当前时间作为基准
    let startTimestamp = Date.now();
    if (task.startedAt) {
      // 统一使用 ISO 8601 格式解析
      startTimestamp = new Date(task.startedAt).getTime();

      // 验证时间戳有效性
      if (isNaN(startTimestamp)) {
        console.warn("[Timer] 无效的开始时间:", task.startedAt);
        startTimestamp = Date.now();
      }
    }

    const timer = setInterval(() => {
      const now = Date.now();
      // Prevent negative elapsed time (if clock skew)
      const diff = Math.max(0, Math.floor((now - startTimestamp) / 1000));
      setElapsedTime(diff);
    }, 1000);

    return () => clearInterval(timer);
  }, [task?.status, task?.startedAt]);

  const formatDuration = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  const estimateTotalTime = useMemo(() => {
    const depth = task?.config?.research_depth || 3;
    const analystCount = task?.config?.analysts?.length || 4;

    // 基础时间 + 深度因子 + 分析师因子
    const baseTime = 120; // 2分钟基础时间
    const depthFactor = depth * 45; // 每级深度 45 秒
    const analystFactor = analystCount * 15; // 每个分析师 15 秒

    return baseTime + depthFactor + analystFactor;
  }, [task?.config?.research_depth, task?.config?.analysts]);

  return (
    <ErrorBoundary>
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
                    className={cn(
                      "flex items-center gap-1",
                      // 🆕 运行中状态添加脉动效果
                      task?.status === "running" && "animate-pulse",
                    )}
                  >
                    {isConnected ? (
                      <>
                        <Wifi className="h-3 w-3" />
                        <span>实时</span>
                        {/* 🆕 显示最后消息时间 */}
                        <span className="text-xs ml-1 opacity-75">
                          ({formatTimeSince(lastMessageTime)})
                        </span>
                      </>
                    ) : (
                      <>
                        <WifiOff className="h-3 w-3" />
                        <span>离线</span>
                      </>
                    )}
                  </Badge>

                  {/* 🆕 耗时/预估显示 */}
                  {task?.status === 'running' && (
                    <div className="flex items-center gap-2 text-xs font-mono bg-secondary/30 px-2 py-1 rounded border border-white/5">
                      <span className="text-muted-foreground">耗时:</span>
                      <span className="text-foreground">{formatDuration(elapsedTime)}</span>
                      <span className="text-muted-foreground mx-1">/</span>
                      <span className="text-muted-foreground">预估: ~{Math.ceil(estimateTotalTime / 60)}分</span>
                    </div>
                  )}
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
              </div>

              {/* 右侧滚动区域 - 详情内容 */}
              <div className="lg:col-span-3 space-y-6">
                {/* Agent 进度网格 - 实时显示 */}
                <Suspense fallback={<CardSkeleton />}>
                  {task.progressDetail?.agent_status &&
                    Object.keys(task.progressDetail.agent_status).length > 0 ? (
                    <AgentProgressGrid
                      agents={ALL_AGENTS.map((name) => {
                        const status =
                          (task.progressDetail?.agent_status?.[name] as
                            | "pending"
                            | "in_progress"
                            | "completed"
                            | "failed") || "pending";
                        return {
                          name,
                          status,
                          progress:
                            status === "completed"
                              ? 100
                              : status === "in_progress"
                                ? 50
                                : 0,
                        };
                      })}
                    />
                  ) : task.status === "running" ? (
                    <Card className="glass-card p-4">
                      <p className="text-sm text-muted-foreground mb-2">
                        正在执行分析任务...
                      </p>
                      <div className="h-2 bg-secondary/30 rounded-full overflow-hidden">
                        <div
                          className="h-full bg-primary/50 transition-all duration-500"
                          style={{ width: `${task.progress}%` }}
                        />
                      </div>
                      <p className="text-xs text-muted-foreground mt-1">
                        进度: {task.progress}%
                      </p>
                    </Card>
                  ) : !isTaskComplete ? (
                    <Card className="glass-card p-4">
                      <p className="text-sm text-muted-foreground">
                        等待 Agent 启动...
                      </p>
                    </Card>
                  ) : null}
                </Suspense>

                {/* 实时日志流 */}
                {(logs.length > 0 || !isTaskComplete) && (
                  <Suspense fallback={<CardSkeleton />}>
                    <LogViewer {...logViewerProps} />
                  </Suspense>
                )}

                {/* 任务完成后显示的内容 - Tab 切换模式 */}
                {isTaskComplete && (
                  <div className="glass-card overflow-hidden">
                    {/* Tab 导航栏 */}
                    <div className="flex border-b border-border/50 bg-secondary/20">
                      {[
                        { key: "decision" as const, icon: Gavel, label: "最终决策" },
                        { key: "reports" as const, icon: FileText, label: "分析报告" },
                        { key: "debate" as const, icon: MessageSquare, label: "辩论过程" },
                      ].map(({ key, icon: Icon, label }) => (
                        <button
                          key={key}
                          onClick={() => setActiveResultTab(key)}
                          className={cn(
                            "flex items-center gap-2 px-5 py-3 text-sm font-medium transition-all border-b-2 -mb-px",
                            activeResultTab === key
                              ? "border-primary text-primary bg-background/50"
                              : "border-transparent text-muted-foreground hover:text-foreground hover:bg-background/30"
                          )}
                        >
                          <Icon className="h-4 w-4" />
                          {label}
                        </button>
                      ))}
                    </div>

                    {/* Tab 内容区 - 使用 calc 确保充分利用视口高度 */}
                    <div className="p-4">
                      <Suspense fallback={<CardSkeleton />}>
                        {activeResultTab === "decision" && (
                          <div className="p-4 bg-secondary/10 rounded-lg min-h-[200px]">
                            {finalDecision ? (
                              <MarkdownRenderer content={finalDecision} />
                            ) : (
                              <p className="text-muted-foreground text-sm text-center py-8">
                                暂无决策内容
                              </p>
                            )}
                          </div>
                        )}
                        {activeResultTab === "reports" && (
                          <ReportsPanel
                            reports={reportsData?.reports || []}
                            isLoading={isDetailsLoading}
                            className="border-0 shadow-none bg-transparent"
                          />
                        )}
                        {activeResultTab === "debate" && (
                          <DebatePanel
                            data={debateData}
                            isLoading={isDetailsLoading}
                            className="border-0 shadow-none bg-transparent"
                          />
                        )}
                      </Suspense>
                    </div>
                  </div>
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
                    {/* 🆕 细粒度当前步骤显示 */}
                    {task.currentAgent && (
                      <Badge variant="outline" className="mt-2 text-xs font-mono bg-primary/5 text-primary border-primary/20">
                        正在执行: {task.currentAgent}
                      </Badge>
                    )}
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
    </ErrorBoundary>
  );
}
