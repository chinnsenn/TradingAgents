"use client";

import React, { useState } from "react";
import Link from "next/link";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { ANALYST_TEAMS, ANALYST_COLORS } from "@/config/constants/analysis";
import {
  AnalysisTask,
  AgentName,
  AgentStatus,
  AnalysisStage,
} from "@/types/analysis";
import { formatDateTime } from "@/lib/utils";
import { cn } from "@/lib/utils";
import {
  Clock,
  ExternalLink,
  AlertCircle,
  TrendingUp,
  ChevronDown,
  ChevronUp,
  TrendingUp as TrendingUpIcon,
  MessageSquare,
  Newspaper,
  BarChart3,
} from "lucide-react";

// ==================== 常量配置 ====================

// Agent 团队配置（按执行顺序）
const AGENT_TEAMS = [
  {
    id: "analyst_team",
    name: "分析师团队",
    description: "多维度市场分析",
    order: 1,
    agents: [
      "Market Analyst",
      "Social Analyst",
      "News Analyst",
      "Fundamentals Analyst",
    ],
  },
  {
    id: "research_team",
    name: "研究团队",
    description: "多空观点辩论",
    order: 2,
    agents: ["Bull Researcher", "Bear Researcher", "Research Manager"],
  },
  {
    id: "trading_team",
    name: "交易团队",
    description: "制定交易策略",
    order: 3,
    agents: ["Trader"],
  },
  {
    id: "risk_management",
    name: "风险管理",
    description: "风险评估与辩论",
    order: 4,
    agents: ["Risky Analyst", "Neutral Analyst", "Safe Analyst"],
  },
  {
    id: "portfolio_management",
    name: "投资组合",
    description: "最终投资建议",
    order: 5,
    agents: ["Portfolio Manager"],
  },
] as const;

// 阶段标签
const STAGE_LABELS: Record<AnalysisStage, string> = {
  analyst_team: "分析师团队",
  research_team: "研究团队",
  trading_team: "交易团队",
  risk_management: "风险管理",
  portfolio_management: "投资组合管理",
} as const;

// 状态配置
const STATUS_CONFIG = {
  pending: { color: "warning" as const, text: "等待中" },
  running: { color: "info" as const, text: "运行中" },
  // 🆕 添加 progress 状态（与 running 相同）
  progress: { color: "info" as const, text: "运行中" },
  success: { color: "success" as const, text: "已完成" },
  failed: { color: "error" as const, text: "已失败" },
  cancelled: { color: "secondary" as const, text: "已取消" },
} as const;

// Agent 状态圆点配置
const AGENT_STATUS_DOTS: Record<
  AgentStatus,
  { icon: string; colorClass: string; label: string }
> = {
  pending: { icon: "○", colorClass: "bg-muted-foreground/30", label: "等待" },
  in_progress: {
    icon: "◐",
    colorClass: "bg-blue-500 animate-pulse",
    label: "进行中",
  },
  completed: { icon: "●", colorClass: "bg-green-500", label: "完成" },
  failed: { icon: "✕", colorClass: "bg-red-500", label: "失败" },
} as const;

// Agent 中文名称映射
const AGENT_NAME_MAP: Record<AgentName, string> = {
  "Market Analyst": "市场分析师",
  "Social Analyst": "社交分析师",
  "News Analyst": "新闻分析师",
  "Fundamentals Analyst": "基本面分析师",
  "Bull Researcher": "多头研究员",
  "Bear Researcher": "空头研究员",
  "Research Manager": "研究经理",
  Trader: "交易员",
  "Risky Analyst": "激进分析师",
  "Neutral Analyst": "中性分析师",
  "Safe Analyst": "保守分析师",
  "Risk Judge": "风控裁判",
  "Portfolio Manager": "投资组合经理",
} as const;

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

// ==================== 类型定义 ====================

interface TaskCardProps {
  task: AnalysisTask;
}

// ==================== 状态圆点组件 ====================

function AgentStatusDot({
  status,
  size = "md",
}: {
  status: string;
  size?: "sm" | "md" | "lg";
}) {
  const config = AGENT_STATUS_DOTS[status as keyof typeof AGENT_STATUS_DOTS];
  if (!config) return null;

  const sizeClasses = {
    sm: "w-3 h-3 text-[8px]",
    md: "w-4 h-4 text-[10px]",
    lg: "w-5 h-5 text-xs",
  };

  return (
    <span
      className={cn(
        "inline-flex items-center justify-center rounded",
        config.colorClass,
        sizeClasses[size],
      )}
      title={`${status}: ${config.label}`}
    >
      {config.icon}
    </span>
  );
}

// ==================== Agent 团队状态组件 ====================

function AgentTeamSection({
  team,
  agentStatus,
}: {
  team: (typeof AGENT_TEAMS)[number];
  agentStatus: Record<string, string>;
}) {
  const agents = team.agents;
  const total = agents.length;

  const completed = agents.filter((a) => agentStatus[a] === "completed").length;
  const inProgress = agents.filter(
    (a) => agentStatus[a] === "in_progress",
  ).length;
  const failed = agents.filter((a) => agentStatus[a] === "failed").length;

  let statusText = "";
  if (failed > 0) {
    statusText = `${failed} 个失败`;
  } else if (inProgress > 0) {
    statusText = `${completed}/${total} 进行中`;
  } else {
    statusText = `${completed}/${total} 完成`;
  }

  return (
    <div className="p-3 rounded-lg bg-muted/30 border border-border/50">
      <div className="flex items-center justify-between mb-2">
        <div>
          <span className="text-sm font-medium">{team.name}</span>
          <span className="text-xs text-muted-foreground ml-2">
            {team.description}
          </span>
        </div>
        <span className="text-xs text-muted-foreground">{statusText}</span>
      </div>
      <div className="flex flex-wrap gap-1.5">
        {agents.map((agent) => {
          const status = agentStatus[agent] || "pending";
          return (
            <div
              key={agent}
              className="flex items-center gap-1.5 px-1.5 py-0.5 rounded bg-background/50"
              title={`${AGENT_NAME_MAP[agent]}: ${status}`}
            >
              <AgentStatusDot status={status} size="sm" />
              <span className="text-xs text-muted-foreground hidden sm:inline">
                {AGENT_NAME_MAP[agent]}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}

// ==================== Agent 状态网格组件 ====================

function AgentStatusGrid({
  agentStatus,
}: {
  agentStatus: Record<string, string>;
}) {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
      {AGENT_TEAMS.map((team) => (
        <AgentTeamSection key={team.id} team={team} agentStatus={agentStatus} />
      ))}
    </div>
  );
}

// ==================== 进度区域组件 ====================

function ProgressSection({ task }: { task: AnalysisTask }) {
  const statusConfig =
    STATUS_CONFIG[task.status as keyof typeof STATUS_CONFIG] ||
    STATUS_CONFIG.pending;

  if (task.status === "pending") {
    return (
      <div className="flex items-center gap-2 text-sm text-muted-foreground">
        <Clock className="h-4 w-4 animate-pulse" />
        <span>等待分析引擎处理...</span>
      </div>
    );
  }

  const progressDetail = task.progressDetail;
  const stageLabel = progressDetail
    ? STAGE_LABELS[progressDetail.stage as keyof typeof STAGE_LABELS]
    : undefined;

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between">
        {stageLabel ? (
          <Badge variant="info" className="flex items-center gap-1.5">
            <span
              className={cn(
                "w-2 h-2 rounded-full",
                task.status === "running" && "animate-pulse bg-blue-400",
              )}
            />
            {stageLabel}
          </Badge>
        ) : (
          <Badge
            variant={statusConfig.color}
            className="flex items-center gap-1"
          >
            <Clock
              className={cn(
                "h-3.5 w-3.5",
                task.status === "running" && "animate-pulse",
              )}
            />
            {statusConfig.text}
          </Badge>
        )}
        <span className="text-sm font-mono">{task.progress}%</span>
      </div>
      <Progress value={task.progress} className="h-2" />
      {task.status === "running" && progressDetail?.current_step && (
        <p className="text-xs text-muted-foreground truncate">
          {progressDetail.current_step}
        </p>
      )}
    </div>
  );
}

// ==================== 元数据区域组件 ====================

function MetaSection({ task }: { task: AnalysisTask }) {
  // 处理 config 为 null 的情况
  const analysts = task.config?.analysts || [];
  const researchDepth =
    task.config?.researchDepth ?? task.config?.research_depth ?? 3;
  const estimatedCost = task.config?.estimatedCost;

  return (
    <div className="flex flex-wrap gap-y-2 text-sm">
      {/* 分析师团队 - 独占一行富样式显示 */}
      <div className="w-full mb-2">
        <span className="text-muted-foreground text-xs mb-2 block">
          分析师团队
        </span>
        <div className="flex flex-wrap gap-2">
          {analysts.length > 0 ? (
            analysts.map((analyst) => {
              const colorConfig = ANALYST_COLORS[analyst];
              const IconClass = colorConfig
                ? ANALYST_ICON_MAP[colorConfig.icon]
                : TrendingUpIcon;

              return (
                <div
                  key={analyst}
                  className={cn(
                    "flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg",
                    "border border-current/10",
                    "transition-all hover:scale-105 hover:shadow-md",
                    colorConfig?.bg || "bg-muted",
                    colorConfig?.color || "text-foreground"
                  )}
                >
                  <IconClass className="h-3.5 w-3.5" />
                  <span className="text-xs font-medium">
                    {getAnalystName(analyst)}
                  </span>
                </div>
              );
            })
          ) : (
            <span className="text-xs text-muted-foreground italic">
              未配置分析师
            </span>
          )}
        </div>
      </div>

      {/* 其他元数据保持原样 */}
      <div className="flex items-center gap-2 mr-6">
        <span className="text-muted-foreground">深度:</span>
        <span>{researchDepth} 级</span>
      </div>
      {estimatedCost && (
        <div className="flex items-center gap-2 mr-6">
          <span className="text-muted-foreground">成本:</span>
          <span className="font-mono">${estimatedCost.toFixed(2)}</span>
        </div>
      )}
      {/* 相对时间 pill */}
      {task.completedAt && task.status === "success" && (
        <div className="flex items-center gap-2 ml-auto">
          <span className="text-muted-foreground">完成于</span>
          <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium bg-muted text-muted-foreground">
            {formatRelativeTime(task.completedAt)}
          </span>
        </div>
      )}
      {task.startedAt && task.status === "running" && (
        <div className="flex items-center gap-2 ml-auto">
          <span className="text-muted-foreground">开始于</span>
          <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium bg-muted text-muted-foreground">
            {formatRelativeTime(task.startedAt)}
          </span>
        </div>
      )}
    </div>
  );
}

// ==================== 安全日期格式化 ====================

function safeFormatDate(dateStr: string | undefined): string {
  if (!dateStr) return "-";
  const date = new Date(dateStr);
  if (isNaN(date.getTime())) return "-";
  return formatDateTime(date);
}

// ==================== 相对时间格式化 ====================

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
  if (diffMin < 60) return `${diffMin} 分钟前`;
  if (diffHour < 24) return `${diffHour} 小时前`;
  if (diffDay < 7) return `${diffDay} 天前`;
  return formatDateTime(date);
}

// ==================== 决策样式配置 ====================

const DECISION_CONFIG = {
  BUY: {
    bgClass: "bg-emerald-500/10",
    borderClass: "border-emerald-500/30",
    textClass: "text-emerald-400",
    label: "买入",
  },
  SELL: {
    bgClass: "bg-red-500/10",
    borderClass: "border-red-500/30",
    textClass: "text-red-400",
    label: "卖出",
  },
  HOLD: {
    bgClass: "bg-amber-500/10",
    borderClass: "border-amber-500/30",
    textClass: "text-amber-400",
    label: "持有",
  },
} as const;

// ==================== 元数据区域组件 ====================

function ActionButtons({ task }: { task: AnalysisTask }) {
  if (task.status === "running") {
    return (
      <Link href={`/live/${task.id}`} className="flex-1">
        <Button className="w-full glass-button">
          <ExternalLink className="h-4 w-4 mr-2" />
          查看详情
        </Button>
      </Link>
    );
  }

  if (task.status === "success") {
    return (
      <Link href={`/live/${task.id}`} className="flex-1">
        <Button variant="outline" className="w-full">
          <ExternalLink className="h-4 w-4 mr-2" />
          查看报告
        </Button>
      </Link>
    );
  }

  if (task.status === "pending") {
    return (
      <Button variant="outline" className="w-full" disabled>
        <Clock className="h-4 w-4 mr-2" />
        等待处理
      </Button>
    );
  }

  return null;
}

// ==================== 主组件 ====================

function TaskCardComponent({ task }: TaskCardProps) {
  const [expanded, setExpanded] = useState(false);

  const statusConfig =
    STATUS_CONFIG[task.status as keyof typeof STATUS_CONFIG] ||
    STATUS_CONFIG.pending;

  return (
    <Card
      className={cn(
        "glass-card hover-card transition-all duration-200",
        task.status === "running" &&
        "border-blue-500/30 shadow-lg shadow-blue-500/20",
        expanded && "ring-2 ring-blue-500/20",
      )}
    >
      {/* 头部 */}
      <CardHeader className="pb-3">
        <div className="flex items-start justify-between">
          <div className="flex items-center space-x-3">
            <div className="p-2 rounded-lg bg-blue-500/10">
              <TrendingUp className="h-5 w-5 text-blue-400" />
            </div>
            <div>
              <h3 className="text-xl font-bold">{task.ticker || "-"}</h3>
              <p className="text-sm text-muted-foreground mt-0.5">
                {safeFormatDate(task.date)}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <Badge
              variant={statusConfig.color}
              className="flex items-center space-x-1"
            >
              <Clock
                className={cn(
                  "h-4 w-4",
                  task.status === "running" && "animate-pulse",
                )}
              />
              <span>{statusConfig.text}</span>
            </Badge>
            {/* 展开/收起按钮（仅运行中显示） */}
            {task.status === "running" && (
              <Button
                variant="ghost"
                size="icon"
                className="h-8 w-8"
                onClick={() => setExpanded(!expanded)}
              >
                {expanded ? (
                  <ChevronUp className="h-4 w-4" />
                ) : (
                  <ChevronDown className="h-4 w-4" />
                )}
              </Button>
            )}
          </div>
        </div>
      </CardHeader>

      <CardContent className="space-y-4">
        {/* 进度区域 */}
        <ProgressSection task={task} />

        {/* 元数据区域 */}
        <MetaSection task={task} />

        {/* 任务摘要 */}
        {task.summary && (
          <p className="text-sm text-muted-foreground">{task.summary}</p>
        )}

        {/* 最终决策（成功后显示） */}
        {task.status === "success" &&
          task.recommendation &&
          (() => {
            const normalizedRec =
              task.recommendation.toUpperCase() as keyof typeof DECISION_CONFIG;
            const config =
              DECISION_CONFIG[normalizedRec] || DECISION_CONFIG.HOLD;
            return (
              <div
                className={cn(
                  "p-3 rounded-lg border",
                  config.bgClass,
                  config.borderClass,
                )}
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs text-muted-foreground">
                    最终决策
                  </span>
                  <span className={cn("text-lg font-bold", config.textClass)}>
                    {config.label}
                  </span>
                </div>
              </div>
            );
          })()}

        {/* 错误信息（失败后显示） */}
        {task.status === "failed" && task.error && (
          <div className="p-3 rounded-lg bg-red-500/10 border border-red-500/20 flex items-start gap-2">
            <AlertCircle className="h-4 w-4 text-red-400 mt-0.5 flex-shrink-0" />
            <p className="text-sm text-red-300">{task.error}</p>
          </div>
        )}

        {/* Agent 状态网格（展开后显示） */}
        {expanded && task.progressDetail && (
          <div className="pt-3 border-t border-border/50">
            <AgentStatusGrid agentStatus={task.progressDetail.agent_status} />
          </div>
        )}

        {/* 操作按钮 */}
        <ActionButtons task={task} />
      </CardContent>
    </Card>
  );
}

// ==================== 导出 ====================

export const TaskCard = React.memo(
  TaskCardComponent,
  (prevProps, nextProps) => {
    return (
      prevProps.task.id === nextProps.task.id &&
      prevProps.task.status === nextProps.task.status &&
      prevProps.task.progress === nextProps.task.progress &&
      prevProps.task.currentAgent === nextProps.task.currentAgent &&
      prevProps.task.error === nextProps.task.error &&
      prevProps.task.recommendation === nextProps.task.recommendation &&
      JSON.stringify(prevProps.task.progressDetail) ===
      JSON.stringify(nextProps.task.progressDetail)
    );
  },
);

TaskCard.displayName = "TaskCard";
