"use client";

import Link from "next/link";
import { GlassCard } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { AnalysisTask, AnalysisStatus } from "@/types/analysis";
import { cn } from "@/lib/utils";
import {
  Clock,
  CheckCircle,
  XCircle,
  Loader,
  TrendingUp,
  ChevronDown,
  ChevronUp,
} from "lucide-react";

// ==================== 阶段标签（从 TaskCard 迁移） ====================

const STAGE_LABELS: Record<string, string> = {
  analyst_team: "分析师团队",
  research_team: "研究团队",
  trading_team: "交易团队",
  risk_management: "风险管理",
  portfolio_management: "投资组合",
};

// ==================== 状态配置（从 TaskCard 迁移） ====================

const STATUS_CONFIG: Record<
  AnalysisStatus,
  { icon: typeof Clock; color: string; bgColor: string; label: string }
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
  // 🆕 添加 progress 状态（与 running 相同）
  progress: {
    icon: Loader,
    color: "text-blue-400",
    bgColor: "bg-blue-500/20",
    label: "运行中",
  },
  cancelled: {
    icon: XCircle,
    color: "text-gray-400",
    bgColor: "bg-gray-500/20",
    label: "已取消",
  },
} as const;

// ==================== 决策配置（从 TaskCard 迁移） ====================

const DECISION_CONFIG = {
  BUY: {
    bgClass: "bg-emerald-500/20",
    borderClass: "border-emerald-500/30",
    textClass: "text-emerald-400",
    label: "买入",
  },
  SELL: {
    bgClass: "bg-red-500/20",
    borderClass: "border-red-500/30",
    textClass: "text-red-400",
    label: "卖出",
  },
  HOLD: {
    bgClass: "bg-amber-500/20",
    borderClass: "border-amber-500/30",
    textClass: "text-amber-400",
    label: "持有",
  },
} as const;

// ==================== 工具函数 ====================

function formatRelativeTime(dateStr: string | undefined): string {
  if (!dateStr) return "-";
  const date = new Date(dateStr);
  if (isNaN(date.getTime())) return "-";

  const now = new Date();
  const diffMs = now.getTime() - date.getTime();
  const diffSec = Math.floor(diffMs / 1000);
  const diffMin = Math.floor(diffSec / 60);
  const diffHour = Math.floor(diffMin / 60);
  const diffDay = Math.floor(diffHour / 24);

  if (diffSec < 60) return "刚刚";
  if (diffMin < 60) return `${diffMin}分钟前`;
  if (diffHour < 24) return `${diffHour}小时前`;
  if (diffDay < 7) return `${diffDay}天前`;
  return date.toLocaleDateString("zh-CN");
}

function formatDate(dateStr: string | undefined): string {
  if (!dateStr) return "-";
  const date = new Date(dateStr);
  if (isNaN(date.getTime())) return "-";
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
}

// ==================== 第1行: 股票信息 + 状态 ====================

function HeaderRow({
  ticker,
  date,
  status,
  recommendation,
}: {
  ticker: string;
  date: string;
  status: AnalysisStatus;
  recommendation?: string;
}) {
  const config = STATUS_CONFIG[status] || STATUS_CONFIG.pending;
  const Icon = config.icon;

  // 成功后显示决策徽章
  const showDecision = status === "success" && recommendation;
  const normalizedRec =
    recommendation?.toUpperCase() as keyof typeof DECISION_CONFIG;
  const decisionConfig = showDecision
    ? DECISION_CONFIG[normalizedRec] || DECISION_CONFIG.HOLD
    : null;

  return (
    <div className="flex items-center justify-between">
      <div className="flex items-center gap-3">
        {/* 股票图标 */}
        <div className="w-10 h-10 rounded-lg bg-gradient-to-br from-blue-500/20 to-blue-600/20 flex items-center justify-center border border-blue-500/30">
          <TrendingUp className="w-5 h-5 text-blue-400" />
        </div>
        <div>
          <span className="text-xl font-bold font-mono text-foreground">
            {ticker || "—"}
          </span>
          <p className="text-xs text-muted-foreground">{formatDate(date)}</p>
        </div>
      </div>

      <div className="flex items-center gap-2">
        {/* 决策徽章（成功后） */}
        {decisionConfig && (
          <Badge
            className={cn(
              "border",
              decisionConfig.bgClass,
              decisionConfig.borderClass,
              decisionConfig.textClass,
            )}
          >
            {decisionConfig.label}
          </Badge>
        )}
        {/* 状态徽章 */}
        <Badge
          className={cn(
            "flex items-center gap-1.5",
            config.bgColor,
            config.color,
          )}
        >
          <Icon
            className={cn(
              "w-3.5 h-3.5",
              status === "running" && "animate-spin",
            )}
          />
          <span>{config.label}</span>
        </Badge>
      </div>
    </div>
  );
}

// ==================== 第2行: 进度条 + 阶段 ====================

function ProgressRow({ task }: { task: AnalysisTask }) {
  const status = task.status as AnalysisStatus;
  const config = STATUS_CONFIG[status] || STATUS_CONFIG.pending;
  const progressDetail = task.progressDetail;

  // 运行中显示阶段标签
  const showStage = status === "running" && progressDetail?.stage;
  const stageLabel = showStage
    ? STAGE_LABELS[progressDetail.stage] || progressDetail.stage
    : null;

  // 当前步骤
  const currentStep = task.currentAgent || progressDetail?.current_step;

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between text-sm">
        {stageLabel ? (
          <Badge variant="info" className="flex items-center gap-1.5">
            <span className="w-2 h-2 rounded-full bg-blue-400 animate-pulse" />
            {stageLabel}
          </Badge>
        ) : (
          <span className={cn("text-sm", config.color)}>
            {status === "success"
              ? "分析完成"
              : status === "failed"
                ? "分析失败"
                : config.label}
          </span>
        )}
        <span className="font-mono text-blue-400">{task.progress}%</span>
      </div>
      <div className="h-1.5 bg-secondary/50 rounded-full overflow-hidden">
        <div
          className={cn(
            "h-full rounded-full transition-all duration-500",
            status === "running"
              ? "bg-blue-500"
              : status === "success"
                ? "bg-green-500"
                : status === "failed"
                  ? "bg-red-500"
                  : "bg-yellow-500",
          )}
          style={{ width: `${task.progress}%` }}
        />
      </div>
      {currentStep && status === "running" && (
        <p className="text-xs text-muted-foreground truncate">{currentStep}</p>
      )}
    </div>
  );
}

// ==================== 第3行: 元数据 + 时间 ====================

function MetaRow({ task, timeStr }: { task: AnalysisTask; timeStr: string }) {
  const analystsCount = task.config?.analysts?.length || 0;
  const researchDepth =
    task.config?.research_depth ?? task.config?.researchDepth ?? 3;

  return (
    <div className="flex items-center justify-between pt-2 border-t border-border/50">
      <div className="flex items-center gap-3 text-sm text-muted-foreground">
        {/* 分析师数量 */}
        {analystsCount > 0 && (
          <span className="flex items-center gap-1">
            <span className="text-foreground font-medium">{analystsCount}</span>
            位分析师
          </span>
        )}
        {/* 研究深度 */}
        <span className="flex items-center gap-1">
          <span className="text-foreground font-medium">{researchDepth}</span>
          级深度
        </span>
      </div>
      {/* 相对时间 pill */}
      <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium bg-muted text-muted-foreground">
        {timeStr}
      </span>
    </div>
  );
}

// ==================== 主组件 ====================

interface DashboardTaskCardProps {
  task: AnalysisTask;
}

export function DashboardTaskCard({ task }: DashboardTaskCardProps) {
  const status = task.status as AnalysisStatus;
  const timeStr = formatRelativeTime(task.completedAt || task.createdAt);

  return (
    <Link href={`/live/${task.id}`}>
      <GlassCard
        variant="hover"
        className="p-4 group cursor-pointer transition-all duration-300 hover:shadow-lg hover:shadow-blue-500/10 w-full"
      >
        {/* 第1行: 股票信息 + 状态 */}
        <HeaderRow
          ticker={task.ticker}
          date={task.date}
          status={status}
          recommendation={task.recommendation}
        />

        {/* 第2行: 进度条 + 阶段 */}
        <div className="my-3">
          <ProgressRow task={task} />
        </div>

        {/* 第3行: 元数据 + 时间 */}
        <MetaRow task={task} timeStr={timeStr} />

        {/* 悬停光效 */}
        <div className="absolute inset-0 rounded-xl bg-gradient-to-r from-blue-500/5 to-cyan-500/5 opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none" />
      </GlassCard>
    </Link>
  );
}

// ==================== 骨架屏 ====================

export function DashboardTaskCardSkeleton() {
  return (
    <GlassCard className="p-4 w-full">
      <div className="space-y-4 animate-pulse">
        {/* 第1行骨架 */}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg bg-secondary/50" />
            <div>
              <div className="h-6 w-16 bg-secondary/50 rounded" />
              <div className="h-3 w-20 bg-secondary/50 rounded mt-1" />
            </div>
          </div>
          <div className="h-6 w-16 bg-secondary/50 rounded" />
        </div>

        {/* 第2行骨架 */}
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <div className="h-5 w-20 bg-secondary/50 rounded" />
            <div className="h-4 w-10 bg-secondary/50 rounded" />
          </div>
          <div className="h-1.5 w-full bg-secondary/50 rounded" />
          <div className="h-3 w-32 bg-secondary/50 rounded" />
        </div>

        {/* 第3行骨架 */}
        <div className="flex items-center justify-between pt-3 border-t border-border/50">
          <div className="flex items-center gap-4">
            <div className="h-4 w-16 bg-secondary/50 rounded" />
            <div className="h-4 w-12 bg-secondary/50 rounded" />
          </div>
          <div className="h-5 w-16 bg-secondary/50 rounded-full" />
        </div>
      </div>
    </GlassCard>
  );
}
