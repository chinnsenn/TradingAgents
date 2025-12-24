/**
 * 实时任务监控 Hook
 * 通过 WebSocket 实时监听任务状态更新
 */

import { useEffect, useState } from "react";
import { useWebSocket } from "./useWebSocket";
import type {
  WebSocketMessage,
  TaskUpdatePayload,
  ProgressPayload,
  LogPayload,
  CompletePayload,
  ErrorPayload,
} from "@/lib/websocket/connection";
import type {
  AnalysisTask,
  AnalysisProgress,
  AnalysisLog,
  TaskProgress,
} from "@/types/analysis";
import {
  getTaskStatus,
  getTaskResult,
  transformTaskResponse,
  getWebSocketToken,
} from "@/lib/api/analysis";
import { useQuery } from "@tanstack/react-query";

export interface UseRealtimeTaskOptions {
  taskId: string;
  enabled?: boolean;
  onTaskUpdate?: (task: AnalysisTask) => void;
  onTaskComplete?: (task: AnalysisTask) => void;
  onTaskError?: (task: AnalysisTask, error: string) => void;
  onLogUpdate?: (logs: AnalysisLog[]) => void;
}

export interface UseRealtimeTaskReturn {
  task: AnalysisTask | null;
  progress: AnalysisProgress | null;
  logs: AnalysisLog[];
  isConnected: boolean;
  error: string | null;
  refetch: () => void;
}

const WEBSOCKET_URL =
  process.env.NEXT_PUBLIC_WS_URL || "ws://localhost:8000/api/v1/ws";

// ==================== 类型守卫函数 ====================

/**
 * 验证是否为有效的任务更新载荷
 */
function isTaskUpdatePayload(data: unknown): data is TaskUpdatePayload {
  if (!data || typeof data !== "object") {
    return false;
  }
  const payload = data as Record<string, unknown>;
  return (
    typeof payload.task_id === "string" && typeof payload.status === "string"
  );
}

/**
 * 验证是否为有效的进度更新载荷
 */
function isProgressPayload(data: unknown): data is ProgressPayload {
  if (!data || typeof data !== "object") {
    return false;
  }
  const payload = data as Record<string, unknown>;
  return (
    typeof payload.stage === "string" &&
    typeof payload.progress === "number" &&
    typeof payload.agent_status === "object" &&
    payload.agent_status !== null
  );
}

/**
 * 验证是否为有效的日志载荷
 */
function isLogPayload(data: unknown): data is LogPayload {
  if (!data || typeof data !== "object") {
    return false;
  }
  const payload = data as Record<string, unknown>;
  return (
    typeof payload.timestamp === "string" &&
    typeof payload.level === "string" &&
    typeof payload.agent === "string" &&
    typeof payload.content === "string"
  );
}

/**
 * 验证是否为有效的完成载荷
 */
function isCompletePayload(data: unknown): data is CompletePayload {
  if (!data || typeof data !== "object") {
    return false;
  }
  const payload = data as Record<string, unknown>;
  return (
    typeof payload.final_decision === "string" &&
    typeof payload.summary === "string"
  );
}

/**
 * 验证是否为有效的错误载荷
 */
function isErrorPayload(data: unknown): data is ErrorPayload {
  if (!data || typeof data !== "object") {
    return false;
  }
  const payload = data as Record<string, unknown>;
  return (
    typeof payload.code === "string" &&
    typeof payload.message === "string" &&
    typeof payload.recoverable === "boolean"
  );
}

// ==================== 辅助函数 ====================

/**
 * 从进度载荷构建 AnalysisProgress
 */
function buildAnalysisProgress(
  taskId: string,
  payload: ProgressPayload,
): AnalysisProgress {
  // 计算当前 Agent 名称
  let currentAgent = "准备中";
  if (payload.current_step) {
    currentAgent = payload.current_step;
  } else if (payload.agent_status) {
    // 查找状态为 in_progress 的 agent
    for (const [agent, status] of Object.entries(payload.agent_status)) {
      if (status === "in_progress") {
        currentAgent = agent;
        break;
      }
    }
  }

  // 将 agent_status 转换为字符串描述
  const completedCount = Object.values(payload.agent_status).filter(
    (s) => s === "completed",
  ).length;
  const agentStatus = `${completedCount}/12 完成`;

  return {
    taskId,
    stage: payload.stage,
    progress: payload.progress,
    currentAgent,
    agentStatus,
  };
}

// ==================== 主 Hook ====================

export function useRealtimeTask(
  options: UseRealtimeTaskOptions,
): UseRealtimeTaskReturn {
  const {
    taskId,
    enabled = true,
    onTaskUpdate,
    onTaskComplete,
    onTaskError,
    onLogUpdate,
  } = options;

  const [logs, setLogs] = useState<AnalysisLog[]>([]);
  const [error, setError] = useState<string | null>(null);

  // 获取初始任务数据
  const { data: taskResponse, refetch: refetchTask } = useQuery({
    queryKey: ["task", taskId],
    queryFn: () => getTaskStatus(taskId),
    enabled: enabled && !!taskId,
  });

  // 使用本地状态来合并 WebSocket 和 API 数据
  const [localTask, setLocalTask] = useState<AnalysisTask | null>(null);

  // 当 API 响应更新时，同步到本地状态
  useEffect(() => {
    if (taskResponse) {
      const transformedTask = transformTaskResponse(taskResponse);
      setLocalTask(transformedTask);
    }
  }, [taskResponse]);

  const task = localTask;

  // 设置定时刷新
  useEffect(() => {
    if (!task || !enabled) return;

    let interval: NodeJS.Timeout | null = null;

    // 如果任务还在运行，每5秒刷新一次
    if (task.status === "running" || task.status === "pending") {
      interval = setInterval(() => {
        refetchTask();
      }, 5000);
    }

    return () => {
      if (interval) {
        clearInterval(interval);
      }
    };
  }, [task, enabled, refetchTask]);

  // 计算进度
  const progress: AnalysisProgress | null = task
    ? {
        taskId: task.id,
        stage: task.stage || "analyst_team",
        progress: task.progress,
        currentAgent: task.currentAgent || "准备中",
        agentStatus: task.status === "running" ? "正在执行分析..." : "等待中",
      }
    : null;

  // WebSocket 连接
  const [wsToken, setWsToken] = useState<string | null>(null);

  // 获取 WebSocket 令牌
  useEffect(() => {
    if (enabled && taskId) {
      getWebSocketToken(taskId)
        .then((response) => {
          setWsToken(response.token);
        })
        .catch((err) => {
          console.error("获取 WebSocket 令牌失败:", err);
          // 即使令牌获取失败，也要尝试连接 WebSocket
          setWsToken(null);
        });
    }
  }, [taskId, enabled]);

  const { isConnected, subscribe, connect } = useWebSocket({
    url: wsToken
      ? `${WEBSOCKET_URL}/${taskId}?token=${wsToken}`
      : `${WEBSOCKET_URL}/${taskId}`,
    autoConnect: false, // 手动控制连接
    onConnect: () => {
      console.log("🔌 已连接到任务 WebSocket:", taskId);
      setError(null);
    },
    onError: (err) => {
      console.error("WebSocket 连接错误:", err);
      setError("连接错误，请检查网络");
    },
  });

  // 当令牌可用时，尝试连接
  useEffect(() => {
    if (enabled && taskId && wsToken) {
      connect();
    }
  }, [enabled, taskId, wsToken, connect]);

  // 订阅任务更新事件
  useEffect(() => {
    if (!taskId) return;

    // 任务更新
    const unsubscribeUpdate = subscribe(
      "task_update",
      (message: WebSocketMessage) => {
        console.log("📡 收到任务更新:", message);
        if (isTaskUpdatePayload(message.payload)) {
          const updatedTask: AnalysisTask = {
            id: message.payload.task_id,
            status: message.payload.status as AnalysisTask["status"],
            progress: message.payload.progress ?? 0,
            currentAgent: message.payload.current_agent,
            // 保留现有任务的配置信息
            ticker: task?.ticker || "",
            date: task?.date || "",
            createdAt: task?.createdAt || new Date().toISOString(),
            config: task?.config || {
              ticker: "",
              date: "",
              analysts: [],
              research_depth: 3,
              researchDepth: 3,
            },
          };
          setLocalTask(updatedTask);
          onTaskUpdate?.(updatedTask);
        }
      },
    );

    // 进度更新
    const unsubscribeProgress = subscribe(
      "task_progress",
      (message: WebSocketMessage) => {
        console.log("📊 收到进度更新:", message);
        const payload = message.payload;
        if (isProgressPayload(payload)) {
          setLocalTask((prev) => {
            if (!prev) return prev;
            return {
              ...prev,
              progress: payload.progress,
              stage: payload.stage,
              currentAgent: payload.current_step,
            };
          });
        }
      },
    );

    // 任务完成
    const unsubscribeComplete = subscribe(
      "task_complete",
      async (message: WebSocketMessage) => {
        console.log("✅ 任务完成:", message);
        if (isCompletePayload(message.payload)) {
          // 获取完整任务结果
          try {
            const result = await getTaskResult(taskId);
            console.log("📄 获取到完整任务结果:", result);

            setLocalTask((prev) => {
              if (!prev) return prev;
              return {
                ...prev,
                status: "success",
                progress: 100,
                recommendation: result.recommendation,
                risk_level: result.risk_level,
                confidence_score: result.confidence_score,
              };
            });
          } catch (err) {
            console.error("获取任务结果失败:", err);
            setLocalTask((prev) => {
              if (!prev) return prev;
              return { ...prev, status: "success", progress: 100 };
            });
          }
        }
        // 回调使用本地状态中的任务数据
        onTaskComplete?.(localTask as AnalysisTask);
      },
    );

    // 任务错误
    const unsubscribeError = subscribe(
      "task_error",
      (message: WebSocketMessage) => {
        console.error("❌ 任务错误:", message);
        if (isErrorPayload(message.payload)) {
          const errorMsg = message.payload.message || "任务执行出错";
          setError(errorMsg);
          refetchTask();
          onTaskError?.(localTask as AnalysisTask, errorMsg);
        }
      },
    );

    // 日志更新
    const unsubscribeLog = subscribe(
      "log_update",
      (message: WebSocketMessage) => {
        console.log("📝 收到日志更新:", message);
        if (isLogPayload(message.payload)) {
          const newLog: AnalysisLog = {
            timestamp: message.payload.timestamp,
            level: message.payload.level,
            agent: message.payload.agent,
            content: message.payload.content,
            tool_call: message.payload.tool_call?.name,
          };
          setLogs((prev) => {
            const newLogs = [...prev, newLog];
            onLogUpdate?.(newLogs);
            return newLogs;
          });
        }
      },
    );

    return () => {
      unsubscribeUpdate();
      unsubscribeProgress();
      unsubscribeComplete();
      unsubscribeError();
      unsubscribeLog();
    };
  }, [
    taskId,
    subscribe,
    refetchTask,
    onTaskUpdate,
    onTaskComplete,
    onTaskError,
    onLogUpdate,
    task,
  ]);

  // 当任务完成或失败时，获取最终结果
  useEffect(() => {
    if (task && (task.status === "success" || task.status === "failed")) {
      getTaskResult(taskId)
        .then((result) => {
          if (result) {
            console.log("📄 获取到任务结果:", result);
            setLocalTask((prev) => {
              if (!prev) return prev;
              return {
                ...prev,
                recommendation: result.recommendation || prev.recommendation,
                risk_level: result.risk_level || prev.risk_level,
                confidence_score:
                  result.confidence_score || prev.confidence_score,
              };
            });
          }
        })
        .catch((err) => {
          console.error("获取任务结果失败:", err);
        });
    }
  }, [task, taskId, onLogUpdate]);

  return {
    task,
    progress,
    logs,
    isConnected,
    error,
    refetch: refetchTask,
  };
}

/**
 * 批量任务实时监控 Hook
 */
export function useRealtimeTasks(taskIds: string[]) {
  const [tasks, setTasks] = useState<Map<string, AnalysisTask>>(new Map());
  const [isConnected, setIsConnected] = useState(false);

  const { subscribe } = useWebSocket({
    url: `${WEBSOCKET_URL}/tasks`,
    autoConnect: taskIds.length > 0,
    onConnect: () => setIsConnected(true),
    onDisconnect: () => setIsConnected(false),
  });

  useEffect(() => {
    if (taskIds.length === 0) return;

    const unsubscribeUpdate = subscribe(
      "task_update",
      (message: WebSocketMessage) => {
        if (isTaskUpdatePayload(message.payload)) {
          const updatedTask: AnalysisTask = {
            id: message.payload.task_id,
            status: message.payload.status as AnalysisTask["status"],
            progress: message.payload.progress ?? 0,
            currentAgent: message.payload.current_agent,
            ticker: "",
            date: "",
            createdAt: new Date().toISOString(),
            config: {
              ticker: "",
              date: "",
              analysts: [],
              research_depth: 3,
              researchDepth: 3,
            },
          };
          setTasks((prev) => {
            const updated = new Map(prev);
            updated.set(message.taskId, updatedTask);
            return updated;
          });
        }
      },
    );

    const unsubscribeComplete = subscribe(
      "task_complete",
      (message: WebSocketMessage) => {
        if (isCompletePayload(message.payload)) {
          const completedTask: AnalysisTask = {
            id: message.taskId,
            status: "success",
            progress: 100,
            ticker: "",
            date: "",
            createdAt: new Date().toISOString(),
            config: {
              ticker: "",
              date: "",
              analysts: [],
              research_depth: 3,
              researchDepth: 3,
            },
          };
          setTasks((prev) => {
            const updated = new Map(prev);
            updated.set(message.taskId, completedTask);
            return updated;
          });
        }
      },
    );

    return () => {
      unsubscribeUpdate();
      unsubscribeComplete();
    };
  }, [taskIds, subscribe]);

  return {
    tasks: Array.from(tasks.values()),
    isConnected,
  };
}
