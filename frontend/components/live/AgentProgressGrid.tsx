"use client";

import { cn } from "@/lib/utils";
import type { AgentProgressItem, AgentStatus } from "@/types/analysis";
import { CheckCircle2, Circle, Clock, XCircle, Loader2 } from "lucide-react";

// Agent 图标映射
const AGENT_ICONS: Record<string, string> = {
  "Market Analyst": "📈",
  "Social Analyst": "💬",
  "News Analyst": "📰",
  "Fundamentals Analyst": "📊",
  "Bull Researcher": "🐂",
  "Bear Researcher": "🐻",
  "Research Manager": "👔",
  Trader: "💼",
  "Risky Analyst": "⚡",
  "Neutral Analyst": "⚖️",
  "Safe Analyst": "🛡️",
  "Risk Judge": "⚖️",
  "Portfolio Manager": "🎯",
};

// Agent 名称简化映射
const AGENT_SHORT_NAMES: Record<string, string> = {
  "Market Analyst": "市场",
  "Social Analyst": "社交",
  "News Analyst": "新闻",
  "Fundamentals Analyst": "基本面",
  "Bull Researcher": "多方",
  "Bear Researcher": "空方",
  "Research Manager": "研究主管",
  Trader: "交易员",
  "Risky Analyst": "激进",
  "Neutral Analyst": "中性",
  "Safe Analyst": "保守",
  "Risk Judge": "风险裁判",
  "Portfolio Manager": "投资经理",
};

interface AgentProgressGridProps {
  agents: AgentProgressItem[];
  className?: string;
}

export function AgentProgressGrid({
  agents,
  className,
}: AgentProgressGridProps) {
  const getStatusIcon = (status: AgentStatus) => {
    switch (status) {
      case "completed":
        return <CheckCircle2 className="h-5 w-5 text-green-500" />;
      case "in_progress":
        return <Loader2 className="h-5 w-5 text-blue-500 animate-spin" />;
      case "failed":
        return <XCircle className="h-5 w-5 text-red-500" />;
      default:
        return <Circle className="h-5 w-5 text-gray-400" />;
    }
  };

  const getStatusColor = (status: AgentStatus) => {
    switch (status) {
      case "completed":
        return "bg-green-500/10 border-green-500/30";
      case "in_progress":
        return "bg-blue-500/10 border-blue-500/30";
      case "failed":
        return "bg-red-500/10 border-red-500/30";
      default:
        return "bg-gray-500/5 border-gray-500/20";
    }
  };

  return (
    <div className={cn("space-y-3", className)}>
      <div className="flex items-center justify-between">
        <h3 className="font-medium text-sm text-muted-foreground">
          Agent 进度
        </h3>
        <span className="text-xs text-muted-foreground">
          {agents.filter((a) => a.status === "completed").length}/
          {agents.length}
        </span>
      </div>

      <div className="grid grid-cols-3 gap-2">
        {agents.map((agent) => (
          <div
            key={agent.name}
            className={cn(
              "flex items-center gap-2 p-2 rounded-lg border transition-all",
              getStatusColor(agent.status),
              // 🆕 添加脉动动画表示运行中状态
              agent.status === "in_progress" &&
              "animate-pulse border-primary shadow-lg shadow-primary/10",
            )}
          >
            {getStatusIcon(agent.status)}
            <div className="flex-1 min-w-0">
              <p className="text-xs font-medium truncate">
                {AGENT_SHORT_NAMES[agent.name] || agent.name}
              </p>
              <p className="text-[10px] text-muted-foreground truncate">
                {agent.progress}%
              </p>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

// 简化的 Agent 进度显示（用于运行中状态）
interface SimpleAgentListProps {
  agentStatus: Record<string, AgentStatus>;
  className?: string;
}

export function SimpleAgentList({
  agentStatus,
  className,
}: SimpleAgentListProps) {
  const agents = Object.entries(agentStatus).map(([name, status]) => ({
    name: name as Parameters<
      typeof AgentProgressGrid
    >[0]["agents"][number]["name"],
    status,
    progress: status === "completed" ? 100 : status === "in_progress" ? 50 : 0,
  }));

  return <AgentProgressGrid agents={agents} className={className} />;
}
