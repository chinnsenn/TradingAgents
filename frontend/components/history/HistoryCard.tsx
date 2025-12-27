"use client";

import React, { useState } from "react";
import Link from "next/link";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { HistoryRecord, AnalysisReports } from "@/types/analysis";
import { formatDateTime } from "@/lib/utils";
import { cn } from "@/lib/utils";
import {
  CheckCircle,
  XCircle,
  TrendingUp,
  ChevronDown,
  ChevronUp,
  FileText,
  ExternalLink,
  Clock,
  Users,
  BarChart,
} from "lucide-react";

interface HistoryCardProps {
  record: HistoryRecord;
}

// ==================== 常量配置 ====================

// 状态配置
const STATUS_CONFIG = {
  pending: { color: "warning" as const, text: "等待中", icon: Clock },
  running: { color: "info" as const, text: "运行中", icon: Clock },
  // 🆕 添加 progress 状态（与 running 相同）
  progress: { color: "info" as const, text: "运行中", icon: Clock },
  success: { color: "success" as const, text: "成功", icon: CheckCircle },
  failed: { color: "error" as const, text: "失败", icon: XCircle },
  cancelled: { color: "secondary" as const, text: "已取消", icon: XCircle },
} as const;

// 决策样式配置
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

// 分析师中文名称映射
const ANALYST_NAME_MAP: Record<string, string> = {
  market: "市场",
  social: "社交",
  news: "新闻",
  fundamentals: "基本面",
};

// 报告名称映射
const REPORT_NAME_MAP: Record<string, string> = {
  market_report: "市场分析报告",
  sentiment_report: "情绪分析报告",
  news_report: "新闻分析报告",
  fundamentals_report: "基本面报告",
  investment_plan: "投资计划",
  trader_investment_plan: "交易投资计划",
  final_trade_decision: "最终交易决策",
};

// ==================== 辅助函数 ====================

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

function getReportList(
  reports?: AnalysisReports,
): { key: string; name: string; path: string }[] {
  if (!reports || Object.keys(reports).length === 0) return [];

  return Object.entries(reports)
    .filter(([, value]) => value)
    .map(([key, path]) => ({
      key,
      name: REPORT_NAME_MAP[key] || key,
      path,
    }));
}

// ==================== 子组件：状态徽章 ====================

function StatusBadge({ status }: { status: keyof typeof STATUS_CONFIG }) {
  const config = STATUS_CONFIG[status];
  const Icon = config.icon;

  // 根据状态返回图标颜色
  const iconColorClass =
    status === "success"
      ? "text-green-400"
      : status === "failed" || status === "cancelled"
        ? "text-red-400"
        : "text-blue-400";

  return (
    <Badge variant={config.color} className="flex items-center gap-1">
      <Icon className={cn("h-4 w-4", iconColorClass)} />
      <span>{config.text}</span>
    </Badge>
  );
}

// ==================== 子组件：决策卡片 ====================

function DecisionCard({ recommendation }: { recommendation?: string }) {
  if (!recommendation) return null;

  const normalizedRec =
    recommendation.toUpperCase() as keyof typeof DECISION_CONFIG;
  const config = DECISION_CONFIG[normalizedRec] || DECISION_CONFIG.HOLD;

  return (
    <div
      className={cn(
        "p-3 rounded-lg border",
        config.bgClass,
        config.borderClass,
      )}
    >
      <div className="flex items-center justify-between">
        <span className="text-xs text-muted-foreground">最终决策</span>
        <span className={cn("text-lg font-bold", config.textClass)}>
          {config.label}
        </span>
      </div>
    </div>
  );
}

// ==================== 子组件：分析师标签 ====================

function AnalystTags({ analysts }: { analysts: string[] }) {
  return (
    <div className="flex flex-wrap gap-1.5">
      {analysts.map((analyst) => (
        <span
          key={analyst}
          className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium bg-muted text-muted-foreground"
        >
          <Users className="h-3 w-3 mr-1" />
          {ANALYST_NAME_MAP[analyst] || analyst}
        </span>
      ))}
    </div>
  );
}

// ==================== 子组件：操作按钮 ====================

function ActionButtons({ record }: { record: HistoryRecord }) {
  const reports = getReportList(record.reports);
  const hasReports = reports.length > 0;

  if (record.status === "success" && hasReports) {
    return (
      <div className="flex flex-wrap gap-2">
        {reports.map((report) => (
          <Link
            key={report.key}
            href={report.path}
            className="flex-1 min-w-[120px]"
          >
            <Button variant="outline" size="sm" className="w-full">
              <FileText className="h-3 w-3 mr-1" />
              {report.name}
            </Button>
          </Link>
        ))}
      </div>
    );
  }

  if (record.status === "success") {
    return (
      <Link href={`/live/${record.task_id}`} className="flex-1">
        <Button variant="outline" size="sm" className="w-full">
          <ExternalLink className="h-3 w-3 mr-1" />
          查看详情
        </Button>
      </Link>
    );
  }

  return null;
}

// ==================== 主组件 ====================

function HistoryCardComponent({ record }: HistoryCardProps) {
  const [expanded, setExpanded] = useState(false);
  const reports = getReportList(record.reports);
  const hasReports = reports.length > 0;

  return (
    <Card
      className={cn(
        "glass-card hover-card transition-all duration-200",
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
              <h3 className="text-xl font-bold">{record.ticker}</h3>
              <p className="text-sm text-muted-foreground mt-0.5">
                {formatDateTime(new Date(record.date))}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <StatusBadge status={record.status} />
            {hasReports && (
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
        {/* 摘要 */}
        <p
          className={cn(
            "text-sm text-muted-foreground",
            !expanded && "line-clamp-2",
          )}
        >
          {record.summary}
        </p>

        {/* 决策卡片 */}
        <DecisionCard recommendation={record.recommendation} />

        {/* 元数据区域 */}
        <div className="flex flex-wrap gap-y-2 text-sm">
          {/* 分析师 */}
          <div className="flex items-center gap-2 mr-6">
            <span className="text-muted-foreground">分析师:</span>
            <AnalystTags analysts={record.analysts} />
          </div>

          {/* 研究深度 */}
          <div className="flex items-center gap-2 mr-6">
            <BarChart className="h-4 w-4 text-muted-foreground" />
            <span className="text-muted-foreground">深度:</span>
            <span>{record.research_depth} 级</span>
          </div>

          {/* 相对时间 pill */}
          {record.status === "success" && (
            <div className="flex items-center gap-2 ml-auto">
              <span className="text-muted-foreground">完成于</span>
              <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium bg-muted text-muted-foreground">
                {formatRelativeTime(record.created_at)}
              </span>
            </div>
          )}
        </div>

        {/* 任务ID */}
        <div className="text-xs text-muted-foreground/70 font-mono">
          任务ID: {record.task_id}
        </div>

        {/* 报告列表（展开后显示） */}
        {expanded && hasReports && (
          <div className="pt-3 border-t border-border/50 space-y-2">
            <span className="text-xs text-muted-foreground font-medium">
              分析报告
            </span>
            <ActionButtons record={record} />
          </div>
        )}
      </CardContent>
    </Card>
  );
}

// ==================== 导出 ====================

export const HistoryCard = React.memo(
  HistoryCardComponent,
  (prevProps, nextProps) => {
    return (
      prevProps.record.task_id === nextProps.record.task_id &&
      prevProps.record.status === nextProps.record.status &&
      prevProps.record.summary === nextProps.record.summary &&
      prevProps.record.recommendation === nextProps.record.recommendation &&
      JSON.stringify(prevProps.record.analysts) ===
        JSON.stringify(nextProps.record.analysts) &&
      prevProps.record.research_depth === nextProps.record.research_depth &&
      JSON.stringify(prevProps.record.reports) ===
        JSON.stringify(nextProps.record.reports)
    );
  },
);

HistoryCard.displayName = "HistoryCard";
