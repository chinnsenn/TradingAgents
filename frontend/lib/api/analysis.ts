/**
 * 分析任务 API 接口
 */

import { get, post, PaginatedResponse } from "./client";
import type {
  AnalysisTask,
  AnalysisTaskResponse,
  AnalysisResultResponse,
  AnalysisConfig,
  AnalystType,
  AnalysisStage,
  TaskProgress,
  HistoryItem,
  AnalysisStatus,
} from "@/types/analysis";

// ==================== 请求参数类型 ====================

/**
 * 启动分析请求参数
 */
export interface StartAnalysisRequest {
  ticker: string;
  date: string;
  analysts: AnalystType[];
  research_depth: number;
}

/**
 * 任务列表查询参数
 */
export interface TasksQueryParams {
  page?: number;
  limit?: number;
  ticker?: string;
  status?: string;
  date_from?: string;
  date_to?: string;
}

/**
 * 历史记录查询参数
 */
export interface HistoryQueryParams {
  page?: number;
  limit?: number;
  ticker?: string;
  status?: string;
  date_from?: string;
  date_to?: string;
}

/**
 * 取消任务响应
 */
export interface CancelTaskResponse {
  task_id: string;
  status: string;
}

// ==================== API 方法 ====================

/**
 * 启动分析任务
 */
export async function startAnalysis(
  request: StartAnalysisRequest,
): Promise<AnalysisTaskResponse> {
  return post<AnalysisTaskResponse>("/api/v1/analysis/start", request);
}

/**
 * 获取任务状态
 */
export async function getTaskStatus(
  taskId: string,
): Promise<AnalysisTaskResponse> {
  return get<AnalysisTaskResponse>(`/api/v1/analysis/status/${taskId}`);
}

/**
 * 获取分析结果
 */
export async function getTaskResult(
  taskId: string,
): Promise<AnalysisResultResponse> {
  return get<AnalysisResultResponse>(`/api/v1/analysis/result/${taskId}`);
}

/**
 * 取消分析任务
 */
export async function cancelTask(taskId: string): Promise<CancelTaskResponse> {
  return post<CancelTaskResponse>(`/api/v1/analysis/stop/${taskId}`);
}

/**
 * 获取 WebSocket 连接令牌
 */
export async function getWebSocketToken(
  taskId: string,
): Promise<{ token: string }> {
  return get<{ token: string }>(`/api/v1/analysis/token/${taskId}`);
}

/**
 * 获取所有任务列表
 */
export async function getTasks(
  params?: TasksQueryParams,
): Promise<PaginatedResponse<AnalysisTaskResponse>> {
  return get<PaginatedResponse<AnalysisTaskResponse>>(
    "/api/v1/analysis/tasks",
    params as Record<string, string | number | undefined>,
  );
}

/**
 * 获取历史记录
 */
export async function getHistory(
  params?: HistoryQueryParams,
): Promise<PaginatedResponse<HistoryItem>> {
  return get<PaginatedResponse<HistoryItem>>(
    "/api/v1/analysis/history",
    params as Record<string, string | number | undefined>,
  );
}

// ==================== 类型守卫函数 ====================

/**
 * 验证对象是否为有效的任务响应
 */
function isTaskResponseData(data: unknown): data is AnalysisTaskResponse {
  if (!data || typeof data !== "object") {
    return false;
  }

  const response = data as Record<string, unknown>;
  return (
    typeof response.task_id === "string" &&
    typeof response.status === "string" &&
    typeof response.created_at === "string"
  );
}

/**
 * 验证对象是否为有效的任务进度对象
 */
function isTaskProgressData(data: unknown): data is TaskProgress {
  if (!data || typeof data !== "object") {
    return false;
  }

  const progress = data as Record<string, unknown>;
  return (
    typeof progress.stage === "string" &&
    typeof progress.progress === "number" &&
    typeof progress.agent_status === "object" &&
    progress.agent_status !== null
  );
}

/**
 * 验证状态字符串是否有效
 */
function isValidStatus(status: string): status is AnalysisStatus {
  return [
    "pending",
    "running",
    "progress",
    "success",
    "failed",
    "cancelled",
  ].includes(status);
}

/**
 * 验证分析师类型字符串数组
 */
function parseAnalysts(analysts: string[] | undefined): AnalystType[] {
  if (!analysts || !Array.isArray(analysts)) {
    return [];
  }

  const validAnalysts: AnalystType[] = [];
  for (const analyst of analysts) {
    if (["market", "social", "news", "fundamentals"].includes(analyst)) {
      validAnalysts.push(analyst as AnalystType);
    }
  }
  return validAnalysts;
}

// ==================== 数据转换工具 ====================

/**
 * 根据状态字符串获取默认进度值
 */
function getProgressByStatus(status: string): number {
  switch (status) {
    case "pending":
      return 0;
    case "running":
      return 25; // 初始进度设为 25%，让用户看到任务正在进行
    case "progress":
      return 50; // progress 状态显示 50%
    case "success":
      return 100;
    case "failed":
      return 100;
    case "cancelled":
      return 0;
    default:
      return 0;
  }
}

/**
 * 将后端任务响应转换为前端任务格式
 */
export function transformTaskResponse(
  response: AnalysisTaskResponse,
): AnalysisTask {
  // 直接验证必需字段，避免类型守卫导致的 never 类型问题
  const responseObj = response as unknown as Record<string, unknown>;
  const hasRequiredFields =
    typeof responseObj.task_id === "string" &&
    typeof responseObj.status === "string" &&
    typeof responseObj.created_at === "string";

  if (!hasRequiredFields) {
    console.error("任务响应数据验证失败，使用默认值", response);
    return {
      id: responseObj.task_id?.toString() || "",
      ticker: "",
      date: "",
      status: "failed",
      progress: 0,
      createdAt: responseObj.created_at?.toString() || new Date().toISOString(),
      config: {
        ticker: "",
        date: "",
        analysts: [],
        research_depth: 3,
        researchDepth: 3,
      },
    };
  }

  const progressData = response.progress;
  let progressValue = 0;
  let stageValue: AnalysisStage | undefined;
  let currentAgentValue: string | undefined;

  if (isTaskProgressData(progressData)) {
    progressValue = progressData.progress;
    stageValue = progressData.stage;
    currentAgentValue = progressData.current_step;
  } else {
    progressValue = getProgressByStatus(response.status);
  }

  const statusValue = isValidStatus(response.status)
    ? response.status
    : "pending";

  return {
    id: response.task_id,
    ticker: response.config?.ticker || "",
    date: response.config?.date || "",
    status: statusValue,
    progress: progressValue,
    stage: stageValue,
    currentAgent: currentAgentValue || "准备中",
    createdAt: response.created_at,
    startedAt: response.started_at,
    completedAt: response.completed_at,
    recommendation: response.recommendation,
    progressDetail: isTaskProgressData(progressData) ? progressData : null,
    config: {
      ticker: response.config?.ticker || "",
      date: response.config?.date || "",
      analysts: parseAnalysts(response.config?.analysts),
      research_depth: response.config?.research_depth || 3,
      researchDepth: response.config?.research_depth || 3,
      llmProvider: response.config?.llm_provider || "",
      estimatedCost: response.config?.estimated_cost
        ? parseFloat(response.config.estimated_cost)
        : undefined,
    },
  };
}
