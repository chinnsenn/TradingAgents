/**
 * WebSocket 消息适配器
 * 将后端 GraphEvent 格式转换为前端统一格式
 * 类型转换在此层完成，确保输出强类型数据
 */

import type {
  AnalysisStage,
  AgentStatusMap,
  AgentStatus,
} from "@/types/analysis";

// ==================== 后端事件类型 ====================

export const BackendEventType = {
  GRAPH_START: "graph_start",
  NODE_START: "node_start",
  NODE_END: "node_end",
  PHASE_COMPLETE: "phase_complete",
  GRAPH_END: "graph_end",
  ERROR: "error",
  HEARTBEAT: "heartbeat",
  TASK_PROGRESS: "task_progress",
  LOG_UPDATE: "log_update",
  CONNECTION_ESTABLISHED: "connection_established",
} as const;

export type BackendEventType =
  (typeof BackendEventType)[keyof typeof BackendEventType];

// ==================== 后端消息格式 ====================

/**
 * 后端 GraphEvent 原始格式
 */
export interface BackendGraphEvent {
  type: BackendEventType;
  task_id: string;
  timestamp: number;
  phase: string;
  progress: number;
  node: string | null;
  data: Record<string, unknown>;
}

// ==================== 前端事件类型 ====================

export const FrontendEventType = {
  TASK_UPDATE: "task_update",
  TASK_PROGRESS: "task_progress",
  TASK_COMPLETE: "task_complete",
  TASK_ERROR: "task_error",
  LOG_UPDATE: "log_update",
} as const;

export type FrontendEventType =
  (typeof FrontendEventType)[keyof typeof FrontendEventType];

// ==================== 前端消息格式（强类型）====================

/**
 * 进度更新载荷（node_* -> task_progress）
 * stage 为强类型 AnalysisStage
 * agent_status 为 Partial 类型，支持增量更新
 */
export interface ProgressPayload {
  stage: AnalysisStage;
  progress: number;
  current_step: string | null;
  agent_status: Partial<AgentStatusMap>;
}

/**
 * 任务更新载荷（graph_start -> task_update）
 */
export interface TaskUpdatePayload {
  status: string;
  progress: number;
  current_agent: string | null;
}

/**
 * 任务完成载荷（graph_end -> task_complete）
 */
export interface CompletePayload {
  final_decision: string;
  summary: string;
  recommendation: string;
  risk_level: string;
  confidence_score: number;
}

/**
 * 错误载荷（error -> task_error）
 */
export interface ErrorPayload {
  code: string;
  message: string;
  recoverable: boolean;
}

/**
 * 日志载荷（从 data.logs 提取）
 */
export interface LogPayload {
  timestamp: string;
  level: "info" | "warning" | "error" | "debug";
  agent: string;
  content: string;
}

/**
 * 前端统一消息格式
 */
export interface FrontendWebSocketMessage {
  type: FrontendEventType;
  task_id: string;
  timestamp: number;
  payload:
  | ProgressPayload
  | TaskUpdatePayload
  | CompletePayload
  | ErrorPayload
  | LogPayload;
}

// ==================== 常量定义 ====================

/**
 * 有效的分析阶段列表
 */
const VALID_STAGES: AnalysisStage[] = [
  "analyst_team",
  "research_team",
  "trading_team",
  "risk_management",
  "portfolio_management",
];

/**
 * 默认分析阶段（当后端返回未知阶段时使用）
 */
const DEFAULT_STAGE: AnalysisStage = "analyst_team";

// ==================== 类型守卫 ====================

/**
 * 判断是否为后端消息
 */
export function isBackendGraphEvent(data: unknown): data is BackendGraphEvent {
  if (!data || typeof data !== "object") {
    return false;
  }
  const event = data as Record<string, unknown>;
  return (
    typeof event.type === "string" &&
    typeof event.task_id === "string" &&
    typeof event.timestamp === "number" &&
    typeof event.phase === "string" &&
    typeof event.progress === "number"
  );
}

/**
 * 验证并转换 stage 为 AnalysisStage
 */
function toAnalysisStage(phase: string): AnalysisStage {
  if (VALID_STAGES.includes(phase as AnalysisStage)) {
    return phase as AnalysisStage;
  }
  return DEFAULT_STAGE;
}

// ==================== 适配函数 ====================

/**
 * 将后端消息转换为前端格式
 * 类型转换在此层完成，确保输出强类型数据
 */
export function adaptBackendMessage(
  event: BackendGraphEvent,
): FrontendWebSocketMessage {
  const { type, task_id, timestamp, phase, progress, node, data } = event;

  switch (type) {
    case BackendEventType.CONNECTION_ESTABLISHED:
      return {
        type: FrontendEventType.TASK_UPDATE,
        task_id,
        timestamp,
        payload: {
          status: "connected",
          progress: 0,
          current_agent: null,
        },
      };

    case BackendEventType.GRAPH_START:
      return {
        type: FrontendEventType.TASK_UPDATE,
        task_id,
        timestamp,
        payload: {
          status: "running",
          progress,
          current_agent: node,
        },
      };

    case BackendEventType.NODE_START:
    case BackendEventType.NODE_END:
    case BackendEventType.PHASE_COMPLETE:
      return {
        type: FrontendEventType.TASK_PROGRESS,
        task_id,
        timestamp,
        payload: {
          stage: toAnalysisStage(phase),
          progress,
          current_step: node,
          agent_status: extractAgentStatus(data),
        },
      };

    case BackendEventType.GRAPH_END:
      return {
        type: FrontendEventType.TASK_COMPLETE,
        task_id,
        timestamp,
        payload: {
          final_decision: (data.signal as string) || "",
          summary: (data.summary as string) || "",
          recommendation: (data.recommendation as string) || "",
          risk_level: (data.risk_level as string) || "",
          confidence_score: (data.confidence as number) || 0,
        },
      };

    case BackendEventType.ERROR:
      return {
        type: FrontendEventType.TASK_ERROR,
        task_id,
        timestamp,
        payload: {
          code: (data.error_code as string) || "UNKNOWN",
          message: (data.error as string) || "Unknown error",
          recoverable: (data.recoverable as boolean) ?? false,
        },
      };

    case BackendEventType.HEARTBEAT:
      return {
        type: FrontendEventType.TASK_UPDATE,
        task_id,
        timestamp,
        payload: {
          status: "heartbeat",
          progress,
          current_agent: null,
        },
      };

    case BackendEventType.TASK_PROGRESS:
      return {
        type: FrontendEventType.TASK_PROGRESS,
        task_id,
        timestamp,
        payload: {
          stage: toAnalysisStage(phase),
          progress,
          current_step: node,
          agent_status: extractAgentStatus(data),
        },
      };

    case BackendEventType.LOG_UPDATE:
      return {
        type: FrontendEventType.LOG_UPDATE,
        task_id,
        timestamp,
        payload: {
          timestamp: (data.timestamp as string) || new Date().toISOString(),
          level: (data.level as LogPayload["level"]) || "info",
          agent: (data.agent as string) || (node as string) || "Unknown",
          content: (data.content as string) || "",
        },
      };

    default:
      return {
        type: FrontendEventType.TASK_UPDATE,
        task_id,
        timestamp,
        payload: {
          status: "unknown",
          progress,
          current_agent: node,
        },
      };
  }
}

/**
 * 从 data 中提取 agent_status
 */
function extractAgentStatus(
  data: Record<string, unknown>,
): Partial<AgentStatusMap> {
  if (data.agent_status && typeof data.agent_status === "object") {
    const status = data.agent_status as Record<string, unknown>;
    const result: Partial<AgentStatusMap> = {};
    for (const [key, value] of Object.entries(status)) {
      if (isValidAgentStatus(value)) {
        result[key as keyof AgentStatusMap] = value as AgentStatus;
      }
    }
    return result;
  }
  return {};
}

/**
 * 验证是否为有效的 AgentStatus
 */
function isValidAgentStatus(value: unknown): value is AgentStatus {
  return (
    typeof value === "string" &&
    ["pending", "in_progress", "completed", "failed"].includes(value)
  );
}
