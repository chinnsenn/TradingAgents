import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { AnalysisTask, AnalysisStatus } from "@/types/analysis";
import { formatDateTime } from "@/lib/utils";
import { ANALYST_TEAMS } from "@/config/constants/analysis";
import {
  Activity,
  TrendingUp,
  AlertTriangle,
  CheckCircle,
  XCircle,
  Clock,
} from "lucide-react";

interface TaskOverviewProps {
  task: AnalysisTask;
}

export function TaskOverview({ task }: TaskOverviewProps) {
  const stageInfo = {
    name: task.stage || "未知阶段",
    description: task.currentAgent || "",
  };

  const getAnalystsText = (analysts: string[]) => {
    const analystMap = ANALYST_TEAMS.reduce(
      (acc, team) => {
        acc[team.id] = team.name;
        return acc;
      },
      {} as Record<string, string>,
    );
    return analysts.map((a) => analystMap[a] || a).join(", ");
  };

  // 根据状态获取状态配置
  const getStatusConfig = (status: AnalysisStatus) => {
    switch (status) {
      case "success":
        return {
          icon: CheckCircle,
          label: "已完成",
          variant: "success" as const,
          animate: false,
        };
      case "failed":
        return {
          icon: XCircle,
          label: "失败",
          variant: "destructive" as const,
          animate: false,
        };
      case "running":
        return {
          icon: Activity,
          label: "运行中",
          variant: "info" as const,
          animate: true,
        };
      case "pending":
        return {
          icon: Clock,
          label: "等待中",
          variant: "secondary" as const,
          animate: true,
        };
      default:
        return {
          icon: Activity,
          label: status,
          variant: "secondary" as const,
          animate: false,
        };
    }
  };

  const statusConfig = getStatusConfig(task.status);
  const StatusIcon = statusConfig.icon;

  return (
    <div className="glass-card p-6 space-y-6">
      {/* 任务基本信息 */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-lg bg-blue-500/10">
              <TrendingUp className="h-5 w-5 text-blue-400" />
            </div>
            <div>
              <span className="text-xl font-bold">{task.ticker}</span>
              <p className="text-xs text-muted-foreground mt-0.5">
                {task.date &&
                task.date.trim() &&
                !isNaN(new Date(task.date).getTime())
                  ? formatDateTime(new Date(task.date))
                  : "未知日期"}
              </p>
            </div>
          </div>
          <Badge
            variant={statusConfig.variant}
            className={`flex items-center gap-1 ${statusConfig.animate ? "animate-pulse" : ""}`}
          >
            <StatusIcon className="h-3 w-3" />
            <span>{statusConfig.label}</span>
          </Badge>
        </div>

        {/* 进度条 */}
        <div className="space-y-1">
          <div className="flex items-center justify-between text-xs">
            <span className="text-muted-foreground">整体进度</span>
            <span className="font-medium">{task.progress}%</span>
          </div>
          <Progress value={task.progress} className="h-2" />
          {task.currentAgent && task.status === "running" && (
            <p className="text-xs text-muted-foreground">
              当前执行: {task.currentAgent}
            </p>
          )}
        </div>

        {/* 当前阶段 */}
        {task.status === "running" && (
          <div className="p-3 rounded-lg bg-blue-500/10 border border-blue-500/20">
            <h4 className="text-xs font-medium text-blue-400 mb-0.5">
              当前阶段: {stageInfo.name}
            </h4>
            <p className="text-xs text-muted-foreground">
              {stageInfo.description}
            </p>
          </div>
        )}
      </div>

      {/* 任务摘要 */}
      <div>
        <h4 className="text-xs font-medium text-muted-foreground mb-1">
          任务摘要
        </h4>
        <p className="text-sm">{task.summary || "暂无摘要"}</p>
      </div>

      {/* 推荐建议（任务完成后显示） */}
      {task.status === "success" && task.recommendation && (
        <div className="p-3 rounded-lg bg-green-500/10 border border-green-500/20">
          <h4 className="text-xs font-medium text-green-400 mb-1 flex items-center gap-1">
            <CheckCircle className="h-3 w-3" />
            最终推荐建议
          </h4>
          <p className="text-sm">{task.recommendation}</p>
        </div>
      )}

      {/* 风险等级和置信度（任务完成后显示） */}
      {task.status === "success" &&
        (task.risk_level || task.confidence_score) && (
          <div className="grid grid-cols-2 gap-3">
            {task.risk_level && (
              <div className="p-3 rounded-lg bg-amber-500/10 border border-amber-500/20">
                <div className="flex items-center gap-1 mb-1">
                  <AlertTriangle className="h-3 w-3 text-amber-400" />
                  <span className="text-xs text-amber-400">风险等级</span>
                </div>
                <p className="text-sm font-medium">{task.risk_level}</p>
              </div>
            )}
            {task.confidence_score !== undefined && (
              <div className="p-3 rounded-lg bg-blue-500/10 border border-blue-500/20">
                <div className="flex items-center gap-1 mb-1">
                  <Activity className="h-3 w-3 text-blue-400" />
                  <span className="text-xs text-blue-400">置信度</span>
                </div>
                <p className="text-sm font-medium">
                  {(task.confidence_score * 100).toFixed(0)}%
                </p>
              </div>
            )}
          </div>
        )}

      {/* 任务详情 */}
      <div className="pt-4 border-t border-border/50 space-y-3">
        <h4 className="text-sm font-medium">任务详情</h4>
        <div className="grid grid-cols-2 gap-3 text-xs">
          <div>
            <span className="text-muted-foreground">分析师团队</span>
            <p className="mt-0.5">
              {getAnalystsText(task.config?.analysts || [])}
            </p>
          </div>
          <div>
            <span className="text-muted-foreground">研究深度</span>
            <p className="mt-0.5">{task.config?.researchDepth || 3} 级</p>
          </div>
          <div>
            <span className="text-muted-foreground">LLM 提供商</span>
            <p className="mt-0.5">{task.config?.llmProvider || "--"}</p>
          </div>
          <div>
            <span className="text-muted-foreground">预估成本</span>
            <p className="mt-0.5 font-mono">
              {task.config?.estimatedCost
                ? `$${task.config.estimatedCost.toFixed(2)}`
                : "--"}
            </p>
          </div>
        </div>

        {/* 时间信息 */}
        <div className="pt-2 border-t border-border/50 space-y-1 text-xs">
          <div className="flex justify-between">
            <span className="text-muted-foreground">创建时间</span>
            <span className="text-muted-foreground">
              {formatDateTime(new Date(task.createdAt))}
            </span>
          </div>
          <div className="flex justify-between">
            <span className="text-muted-foreground">开始时间</span>
            <span className="text-muted-foreground">
              {task.startedAt ? formatDateTime(new Date(task.startedAt)) : "-"}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
