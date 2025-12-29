import { Badge } from "@/components/ui/badge";
import { AnalysisTask, AnalysisStatus } from "@/types/analysis";
import { formatDateTime } from "@/lib/utils";
import { ANALYST_TEAMS, ANALYST_COLORS } from "@/config/constants/analysis";
import { Card } from "@/components/ui/card";
import {
  Activity,
  TrendingUp,
  AlertTriangle,
  CheckCircle,
  XCircle,
  Clock,
  Target,
  DollarSign,
  Users,
  Layers,
  Zap,
  Timer,
  TrendingUp as TrendingUpIcon,
  MessageSquare,
  Newspaper,
  BarChart3,
} from "lucide-react";

interface TaskOverviewProps {
  task: AnalysisTask;
}

export function TaskOverview({ task }: TaskOverviewProps) {
  // ==================== 状态映射配置 ====================
  const STATUS_CONFIGS: Record<
    AnalysisStatus,
    {
      icon: typeof Activity;
      label: string;
      variant: "success" | "destructive" | "info" | "warning";
      animate: boolean;
      gradient: string;
    }
  > = {
    success: {
      icon: CheckCircle,
      label: "已完成",
      variant: "success",
      animate: false,
      gradient: "from-emerald-500/20 to-green-500/10",
    },
    failed: {
      icon: XCircle,
      label: "失败",
      variant: "destructive",
      animate: false,
      gradient: "from-red-500/20 to-rose-500/10",
    },
    cancelled: {
      icon: XCircle,
      label: "已取消",
      variant: "warning",
      animate: false,
      gradient: "from-slate-500/20 to-gray-500/10",
    },
    running: {
      icon: Activity,
      label: "运行中",
      variant: "info",
      animate: true,
      gradient: "from-blue-500/20 to-cyan-500/10",
    },
    pending: {
      icon: Clock,
      label: "等待中",
      variant: "warning",
      animate: true,
      gradient: "from-amber-500/20 to-orange-500/10",
    },
    // 🆕 添加 progress 状态（与 running 相同）
    progress: {
      icon: Activity,
      label: "运行中",
      variant: "info",
      animate: true,
      gradient: "from-blue-500/20 to-cyan-500/10",
    },
  };

  // 风险等级映射
  const RISK_CONFIG: Record<string, { color: string; bgGradient: string }> = {
    低: { color: "text-emerald-400", bgGradient: "from-emerald-500/15" },
    中: { color: "text-amber-400", bgGradient: "from-amber-500/15" },
    高: { color: "text-red-400", bgGradient: "from-red-500/15" },
    极高: { color: "text-rose-500", bgGradient: "from-rose-500/20" },
  };

  const statusConfig = STATUS_CONFIGS[task.status] || STATUS_CONFIGS["pending"];
  const StatusIcon = statusConfig.icon;
  const riskConfig = task.risk_level
    ? RISK_CONFIG[task.risk_level] || RISK_CONFIG["中"]
    : null;

  // ==================== 辅助函数 ====================
  const formatCurrency = (value: number) => {
    return new Intl.NumberFormat("en-US", {
      style: "currency",
      currency: "USD",
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }).format(value);
  };

  // 分析师图标映射
  const ANALYST_ICON_MAP: Record<string, typeof TrendingUpIcon> = {
    TrendingUp: TrendingUpIcon,
    MessageSquare,
    Newspaper,
    BarChart3,
  };

  // 获取分析师名称
  const getAnalystName = (id: string) => {
    const team = ANALYST_TEAMS.find((t) => t.id === id);
    return team?.name || id;
  };

  // ==================== 渲染区块 ====================
  return (
    <Card className="glass-card">
      {/* 顶部装饰条 */}
      <div
        className={`absolute top-0 left-0 right-0 h-1.5 bg-gradient-to-r ${statusConfig.gradient}`}
      />

      {/* 主内容区 */}
      <div className="p-5 space-y-5">
        {/* ==================== 头部区域：股票 + 状态 ==================== */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            {/* 图标容器 */}
            <div className="relative">
              <div
                className={`p-2.5 rounded-xl bg-gradient-to-br ${statusConfig.gradient} border border-border/50 shadow-lg shadow-black/20`}
              >
                <TrendingUp
                  className={`h-5 w-5 ${task.status === "running"
                      ? "text-cyan-400"
                      : task.status === "success"
                        ? "text-emerald-400"
                        : task.status === "failed"
                          ? "text-red-400"
                          : "text-amber-400"
                    }`}
                />
              </div>
              {/* 运行状态指示灯 */}
              {task.status === "running" && (
                <span className="absolute -bottom-0.5 -right-0.5 w-3 h-3 bg-cyan-400 rounded-full animate-ping" />
              )}
            </div>

            <div>
              <div className="flex items-center gap-2">
                <span className="text-2xl font-bold tracking-tight">
                  {task.ticker}
                </span>
              </div>
            </div>
          </div>

          {/* 状态徽章 */}
          <Badge
            variant={statusConfig.variant}
            className={`
              px-3 py-1.5 text-xs font-semibold tracking-wide shadow-lg
              ${statusConfig.animate ? "animate-pulse" : ""}
              ${task.status === "running"
                ? "bg-gradient-to-r from-blue-500/20 to-cyan-500/20 border-cyan-500/30 text-cyan-400"
                : task.status === "success"
                  ? "bg-gradient-to-r from-emerald-500/20 to-green-500/20 border-emerald-500/30 text-emerald-400"
                  : task.status === "failed"
                    ? "bg-gradient-to-r from-red-500/20 to-rose-500/20 border-red-500/30 text-red-400"
                    : "bg-gradient-to-r from-amber-500/20 to-orange-500/20 border-amber-500/30 text-amber-400"
              }
            `}
          >
            <StatusIcon className="h-3.5 w-3.5 mr-1.5" />
            {statusConfig.label}
          </Badge>
        </div>

        {/* ==================== 进度区域 ==================== */}
        <div className="relative p-4 rounded-xl bg-gradient-to-r from-muted/50 to-muted/30 border border-border/50">
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center gap-2">
              <div
                className={`p-1.5 rounded-lg ${task.status === "running" ? "bg-blue-500/20" : "bg-emerald-500/20"}`}
              >
                <Target
                  className={`h-4 w-4 ${task.status === "running" ? "text-blue-400" : "text-emerald-400"}`}
                />
              </div>
              <span className="text-sm font-medium">整体进度</span>
            </div>
            <span
              className={`text-lg font-bold tabular-nums ${task.status === "running" ? "text-blue-400" : "text-emerald-400"
                }`}
            >
              {task.progress}%
            </span>
          </div>

          {/* 进度条容器 */}
          <div className="relative h-2.5 bg-muted/60 rounded-full overflow-hidden">
            <div
              className={`absolute inset-y-0 left-0 rounded-full transition-all duration-500 ease-out bg-gradient-to-r ${task.status === "running"
                  ? "from-blue-500 via-cyan-400 to-blue-500"
                  : task.status === "failed"
                    ? "from-red-500 to-rose-500"
                    : "from-emerald-400 via-green-400 to-emerald-500"
                }`}
              style={{ width: `${task.progress}%` }}
            />
            {/* 进度条光泽效果 */}
            <div className="absolute inset-0 bg-gradient-to-b from-white/10 to-transparent pointer-events-none" />
          </div>

          {/* 当前执行信息 */}
          {task.currentAgent && task.status === "running" && (
            <div className="flex items-center gap-2 mt-3 text-xs text-muted-foreground/80">
              <Zap className="h-3.5 w-3.5 text-amber-400 animate-pulse" />
              <span className="font-medium">执行中:</span>
              <span className="text-foreground/80">{task.currentAgent}</span>
            </div>
          )}
        </div>

        {/* ==================== 任务摘要 ==================== */}
        <div className="p-4 rounded-xl bg-gradient-to-br from-muted/40 to-muted/20 border border-border/50">
          <h4 className="text-xs font-semibold text-muted-foreground/70 uppercase tracking-wider mb-2 flex items-center gap-2">
            <Target className="h-3.5 w-3.5" />
            任务摘要
          </h4>
          <p className="text-sm leading-relaxed text-foreground/90">
            {task.summary || (
              <span className="text-muted-foreground/50 italic">暂无摘要</span>
            )}
          </p>
        </div>

        {/* ==================== 推荐建议（成功状态） ==================== */}
        {task.status === "success" && task.recommendation && (
          <div
            className={`
              p-4 rounded-xl border shadow-lg
              ${task.recommendation === "BUY"
                ? "bg-gradient-to-br from-emerald-500/15 to-green-500/10 border-emerald-500/30 shadow-emerald-500/10"
                : task.recommendation === "SELL"
                  ? "bg-gradient-to-br from-red-500/15 to-rose-500/10 border-red-500/30 shadow-red-500/10"
                  : "bg-gradient-to-br from-amber-500/15 to-orange-500/10 border-amber-500/30 shadow-amber-500/10"
              }
            `}
          >
            <h4
              className={`
                text-xs font-semibold uppercase tracking-wider mb-3 flex items-center gap-2
                ${task.recommendation === "BUY"
                  ? "text-emerald-400"
                  : task.recommendation === "SELL"
                    ? "text-red-400"
                    : "text-amber-400"
                }
              `}
            >
              <CheckCircle className="h-3.5 w-3.5" />
              最终推荐建议
            </h4>
            <div className="flex items-center justify-center">
              <Badge
                className={`
                  px-6 py-2 text-base font-bold tracking-wide shadow-lg
                  ${task.recommendation === "BUY"
                    ? "bg-emerald-500/20 text-emerald-400 border-emerald-500/40"
                    : task.recommendation === "SELL"
                      ? "bg-red-500/20 text-red-400 border-red-500/40"
                      : "bg-amber-500/20 text-amber-400 border-amber-500/40"
                  }
                `}
              >
                {task.recommendation}
              </Badge>
            </div>
          </div>
        )}

        {/* ==================== 风险与置信度卡片 ==================== */}
        {task.status === "success" &&
          (task.risk_level || task.confidence_score !== undefined) && (
            <div className="grid grid-cols-2 gap-3">
              {task.risk_level && riskConfig && (
                <div
                  className={`relative overflow-hidden rounded-xl p-4 bg-gradient-to-br ${riskConfig.bgGradient} to-transparent border border-border/50 shadow-lg`}
                >
                  <div className="flex items-center gap-2 mb-2">
                    <div className="p-1.5 rounded-lg bg-background/50 backdrop-blur-sm">
                      <AlertTriangle
                        className={`h-4 w-4 ${riskConfig.color}`}
                      />
                    </div>
                    <span className="text-xs font-medium text-muted-foreground">
                      风险等级
                    </span>
                  </div>
                  <p className={`text-lg font-bold ${riskConfig.color}`}>
                    {task.risk_level}
                  </p>
                </div>
              )}
              {task.confidence_score !== undefined && (
                <div className="relative overflow-hidden rounded-xl p-4 bg-gradient-to-br from-blue-500/10 to-cyan-500/5 border border-border/50 shadow-lg">
                  <div className="flex items-center gap-2 mb-2">
                    <div className="p-1.5 rounded-lg bg-background/50 backdrop-blur-sm">
                      <Activity className="h-4 w-4 text-blue-400" />
                    </div>
                    <span className="text-xs font-medium text-muted-foreground">
                      置信度
                    </span>
                  </div>
                  <p className="text-lg font-bold text-blue-400 tabular-nums">
                    {(task.confidence_score * 100).toFixed(0)}%
                  </p>
                </div>
              )}
            </div>
          )}

        {/* ==================== 任务详情网格 ==================== */}
        <div className="pt-4 border-t border-border/60 space-y-3">
          <h4 className="text-sm font-semibold flex items-center gap-2">
            <Layers className="h-4 w-4 text-muted-foreground" />
            任务详情
          </h4>

          {/* 分析师团队 - 全宽独占一行 */}
          <div className="group p-4 rounded-xl bg-gradient-to-br from-muted/40 to-muted/20 border border-border/50 hover:border-border/80 transition-all">
            <div className="flex items-center gap-2 mb-3">
              <div className="p-1.5 rounded-lg bg-violet-500/20">
                <Users className="h-4 w-4 text-violet-400" />
              </div>
              <span className="text-xs font-medium text-muted-foreground">
                分析师团队
              </span>
            </div>
            <div className="flex flex-wrap gap-2">
              {(task.config?.analysts || []).map((analyst) => {
                const colorConfig = ANALYST_COLORS[analyst];
                const IconClass = colorConfig
                  ? ANALYST_ICON_MAP[colorConfig.icon]
                  : TrendingUpIcon;

                return (
                  <div
                    key={analyst}
                    className={`
                      flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg
                      ${colorConfig?.bg || "bg-muted"} ${colorConfig?.color || "text-foreground"}
                      border border-current/10
                      transition-all hover:scale-105 hover:shadow-md
                    `}
                  >
                    <IconClass className="h-3.5 w-3.5" />
                    <span className="text-xs font-medium">
                      {getAnalystName(analyst)}
                    </span>
                  </div>
                );
              })}
              {(task.config?.analysts || []).length === 0 && (
                <span className="text-xs text-muted-foreground/50 italic">
                  未配置分析师
                </span>
              )}
            </div>
          </div>

          {/* 详情卡片网格 */}
          <div className="grid grid-cols-2 gap-3">
            {/* 研究深度 */}
            <div className="group p-3 rounded-lg bg-gradient-to-br from-muted/40 to-muted/20 border border-border/50 hover:border-border/80 transition-colors">
              <div className="flex items-center gap-2 mb-1.5">
                <Layers className="h-3.5 w-3.5 text-indigo-400" />
                <span className="text-xs text-muted-foreground">研究深度</span>
              </div>
              <p className="text-sm font-medium">
                {task.config?.researchDepth || 3} 级深度分析
              </p>
            </div>

            {/* LLM 提供商 */}
            <div className="group p-3 rounded-lg bg-gradient-to-br from-muted/40 to-muted/20 border border-border/50 hover:border-border/80 transition-colors">
              <div className="flex items-center gap-2 mb-1.5">
                <Zap className="h-3.5 w-3.5 text-amber-400" />
                <span className="text-xs text-muted-foreground">
                  LLM 提供商
                </span>
              </div>
              <p className="text-sm font-medium">
                {task.config?.llmProvider || "--"}
              </p>
            </div>

            {/* 预估成本 */}
            <div className="col-span-2 group p-3 rounded-lg bg-gradient-to-br from-muted/40 to-muted/20 border border-border/50 hover:border-border/80 transition-colors">
              <div className="flex items-center gap-2 mb-1.5">
                <DollarSign className="h-3.5 w-3.5 text-emerald-400" />
                <span className="text-xs text-muted-foreground">预估成本</span>
              </div>
              <p className="text-sm font-mono font-medium">
                {task.config?.estimatedCost
                  ? formatCurrency(task.config.estimatedCost)
                  : "--"}
              </p>
            </div>
          </div>

          {/* ==================== 时间线 ==================== */}
          <div className="mt-4 p-3 rounded-lg bg-gradient-to-r from-muted/30 to-transparent border border-border/40">
            <div className="flex items-center gap-2 mb-3">
              <Timer className="h-4 w-4 text-muted-foreground" />
              <span className="text-xs font-medium text-muted-foreground uppercase tracking-wider">
                时间线
              </span>
            </div>

            <div className="space-y-2.5">
              {/* 创建时间 */}
              <div className="flex items-center justify-between text-xs">
                <div className="flex items-center gap-2">
                  <div className="w-1.5 h-1.5 rounded-full bg-muted-foreground/40" />
                  <span className="text-muted-foreground/70">创建时间</span>
                </div>
                <span className="font-mono text-muted-foreground/80">
                  {formatDateTime(new Date(task.createdAt))}
                </span>
              </div>

              {/* 开始时间 */}
              <div className="flex items-center justify-between text-xs">
                <div className="flex items-center gap-2">
                  <div
                    className={`w-1.5 h-1.5 rounded-full ${task.startedAt
                        ? "bg-blue-400 animate-pulse"
                        : "bg-muted-foreground/30"
                      }`}
                  />
                  <span className="text-muted-foreground/70">开始时间</span>
                </div>
                <span className="font-mono text-muted-foreground/80">
                  {task.startedAt
                    ? formatDateTime(new Date(task.startedAt))
                    : "-"}
                </span>
              </div>

              {/* 完成时间 */}
              {task.completedAt && (
                <div className="flex items-center justify-between text-xs">
                  <div className="flex items-center gap-2">
                    <div className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
                    <span className="text-muted-foreground/70">完成时间</span>
                  </div>
                  <span className="font-mono text-muted-foreground/80">
                    {formatDateTime(new Date(task.completedAt))}
                  </span>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </Card>
  );
}
