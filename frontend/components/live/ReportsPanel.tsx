"use client";

import { useState } from "react";
import { MarkdownRenderer } from "@/components/ui/MarkdownRenderer";
import { cn } from "@/lib/utils";
import type { ReportItem } from "@/types/analysis";
import { FileText, Copy, Check, ChevronRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";

interface ReportsPanelProps {
  reports: ReportItem[];
  isLoading?: boolean;
  className?: string;
}

export function ReportsPanel({
  reports,
  isLoading,
  className,
}: ReportsPanelProps) {
  const [activeTab, setActiveTab] = useState<string>(reports[0]?.type || "");
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const copyToClipboard = async (content: string, id: string) => {
    await navigator.clipboard.writeText(content);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  if (isLoading) {
    return (
      <Card className={cn("glass-card", className)}>
        <CardHeader className="pb-3">
          <CardTitle className="text-sm font-medium flex items-center gap-2">
            <FileText className="h-4 w-4" />
            分析报告
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-3 animate-pulse">
            <div className="flex gap-2">
              {[1, 2, 3].map((i) => (
                <div key={i} className="h-8 w-20 bg-secondary/30 rounded" />
              ))}
            </div>
            <div className="h-40 bg-secondary/20 rounded-lg" />
          </div>
        </CardContent>
      </Card>
    );
  }

  if (!reports || reports.length === 0) {
    return (
      <Card className={cn("glass-card", className)}>
        <CardHeader className="pb-3">
          <CardTitle className="text-sm font-medium flex items-center gap-2">
            <FileText className="h-4 w-4" />
            分析报告
          </CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-sm text-muted-foreground">暂无报告数据</p>
        </CardContent>
      </Card>
    );
  }

  const activeReport = reports.find((r) => r.type === activeTab) || reports[0];

  const getReportTypeLabel = (type: string): string => {
    const labels: Record<string, string> = {
      market: "市场",
      sentiment: "情绪",
      news: "新闻",
      fundamentals: "基本面",
      investment: "投资计划",
      trader: "交易员",
    };
    return labels[type] || type;
  };

  const getReportTypeColor = (type: string): string => {
    const colors: Record<string, string> = {
      market: "bg-blue-500/10 text-blue-500 border-blue-500/30",
      sentiment: "bg-purple-500/10 text-purple-500 border-purple-500/30",
      news: "bg-orange-500/10 text-orange-500 border-orange-500/30",
      fundamentals: "bg-green-500/10 text-green-500 border-green-500/30",
      investment: "bg-cyan-500/10 text-cyan-500 border-cyan-500/30",
      trader: "bg-pink-500/10 text-pink-500 border-pink-500/30",
    };
    return colors[type] || "bg-gray-500/10 text-gray-500 border-gray-500/30";
  };

  // Check if used in Tab mode (when className includes transparent styles)
  const isTabMode = className?.includes("bg-transparent");

  // Tab mode: simplified structure without Card wrapper
  if (isTabMode) {
    return (
      <div className={cn("space-y-3", className)}>
        {/* Tab 切换 */}
        <div className="flex flex-wrap gap-1 p-1 bg-secondary/20 rounded-lg">
          {reports.map((report) => (
            <button
              key={report.type}
              onClick={() => setActiveTab(report.type)}
              className={cn(
                "flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium transition-all",
                activeTab === report.type
                  ? "bg-background shadow-sm"
                  : "hover:bg-background/50 text-muted-foreground",
              )}
            >
              <span
                className={cn(
                  "px-1.5 py-0.5 rounded text-[10px]",
                  getReportTypeColor(report.type),
                )}
              >
                {getReportTypeLabel(report.type)}
              </span>
            </button>
          ))}
        </div>

        {/* 报告内容 - Tab 模式下不限制高度，让外层控制滚动 */}
        <div className="relative">
          <div className="p-4 bg-secondary/10 rounded-lg">
            <MarkdownRenderer content={activeReport.content} />
          </div>

          {/* 复制按钮 */}
          <Button
            variant="ghost"
            size="sm"
            onClick={() =>
              copyToClipboard(activeReport.content, activeReport.type)
            }
            className="absolute top-2 right-2 h-8 w-8 p-0"
          >
            {copiedId === activeReport.type ? (
              <Check className="h-4 w-4 text-green-500" />
            ) : (
              <Copy className="h-4 w-4" />
            )}
          </Button>
        </div>
      </div>
    );
  }

  // Normal mode: with Card wrapper
  return (
    <Card className={cn("glass-card", className)}>
      <CardHeader className="pb-3">
        <CardTitle className="text-sm font-medium flex items-center gap-2">
          <FileText className="h-4 w-4" />
          分析报告
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-3">
        {/* Tab 切换 */}
        <div className="flex flex-wrap gap-1 p-1 bg-secondary/20 rounded-lg">
          {reports.map((report) => (
            <button
              key={report.type}
              onClick={() => setActiveTab(report.type)}
              className={cn(
                "flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium transition-all",
                activeTab === report.type
                  ? "bg-background shadow-sm"
                  : "hover:bg-background/50 text-muted-foreground",
              )}
            >
              <span
                className={cn(
                  "px-1.5 py-0.5 rounded text-[10px]",
                  getReportTypeColor(report.type),
                )}
              >
                {getReportTypeLabel(report.type)}
              </span>
            </button>
          ))}
        </div>

        {/* 报告内容 */}
        <div className="relative">
          <div className="min-h-[400px] max-h-[calc(100vh-300px)] overflow-y-auto p-4 bg-secondary/10 rounded-lg">
            <MarkdownRenderer content={activeReport.content} />
          </div>

          {/* 复制按钮 */}
          <Button
            variant="ghost"
            size="sm"
            onClick={() =>
              copyToClipboard(activeReport.content, activeReport.type)
            }
            className="absolute top-2 right-2 h-8 w-8 p-0"
          >
            {copiedId === activeReport.type ? (
              <Check className="h-4 w-4 text-green-500" />
            ) : (
              <Copy className="h-4 w-4" />
            )}
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}
