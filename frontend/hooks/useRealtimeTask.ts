/**
 * 实时任务监控 Hook
 * 通过 WebSocket 实时监听任务状态更新
 */

import { useEffect, useState, useRef, useCallback } from "react";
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
  DebatePanelData,
  ReportsPanelData,
  MessagesPanelData,
  AgentProgressGrid,
  AgentStatusMap,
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
  // 任务完成后加载的详情数据
  debateData: DebatePanelData | null;
  reportsData: ReportsPanelData | null;
  messagesData: MessagesPanelData | null;
  agentProgress: AgentProgressGrid | null;
  isDetailsLoading: boolean;
  // 降级轮询和诊断状态
  lastMessageTime: number;
  isPolling: boolean;
  diagnostics: {
    wsConnected: boolean;
    messageCount: number;
    reconnectAttempts: number;
  };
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

/**
 * 解析辩论历史文本为数组
 * 正确处理 Markdown 格式，确保标题等元素被正确渲染
 */
function parseHistoryToItems(
  history: string,
): Array<{ speaker: string; content: string }> {
  if (!history) return [];
  const items: Array<{ speaker: string; content: string }> = [];
  const lines = history.split("\n").filter((line) => line.trim());

  // 已知的 speaker 模式列表
  const speakerPatterns = [
    "Bull Analyst:",
    "Bear Analyst:",
    "Risk Analyst:",
    "Safe Analyst:",
    "Neutral Analyst:",
    "Unknown:",
  ];

  for (const line of lines) {
    // 检查是否匹配已知的 speaker 模式
    let matchedSpeaker = null;
    let content = line;

    for (const pattern of speakerPatterns) {
      if (line.startsWith(pattern)) {
        matchedSpeaker = pattern.replace(":", "").trim();
        content = line.slice(pattern.length).trim();
        break;
      }
    }

    if (matchedSpeaker) {
      items.push({
        speaker: matchedSpeaker,
        content: content,
      });
    } else if (line.includes(":")) {
      // 兜底：使用原有的按第一个 `:` 分割逻辑
      const colonIndex = line.indexOf(":");
      items.push({
        speaker: line.slice(0, colonIndex).trim(),
        content: line.slice(colonIndex + 1).trim(),
      });
    } else {
      items.push({ speaker: "Unknown", content: line.trim() });
    }
  }
  return items;
}

// ==================== 常量定义 ====================

const LOG_UPDATE_THROTTLE_MS = 100; // 日志更新节流 100ms
const MAX_LOGS = 1000; // 最多保留 1000 条日志
const LOG_BUFFER_SIZE = 100; // 日志缓冲区大小
const TASK_UPDATE_THROTTLE_MS = 200; // 任务状态更新节流 200ms（从 500ms 优化）
const FALLBACK_POLL_INTERVAL = 2000; // WebSocket 断开时降级轮询 2 秒（从 30s 优化）
const FALLBACK_POLL_TIMEOUT = 5000; // WebSocket 无消息 5 秒后启动降级轮询
const CRITICAL_UPDATE_THROTTLE_MS = 0; // 关键更新无节流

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

  // 使用 useRef 存储回调，稳定依赖
  const onTaskUpdateRef = useRef(onTaskUpdate);
  const onTaskCompleteRef = useRef(onTaskComplete);
  const onTaskErrorRef = useRef(onTaskError);
  const onLogUpdateRef = useRef(onLogUpdate);

  // 同步更新 ref
  useEffect(() => {
    onTaskUpdateRef.current = onTaskUpdate;
  }, [onTaskUpdate]);
  useEffect(() => {
    onTaskCompleteRef.current = onTaskComplete;
  }, [onTaskComplete]);
  useEffect(() => {
    onTaskErrorRef.current = onTaskError;
  }, [onTaskError]);
  useEffect(() => {
    onLogUpdateRef.current = onLogUpdate;
  }, [onLogUpdate]);

  const [logs, setLogs] = useState<AnalysisLog[]>([]);
  const [error, setError] = useState<string | null>(null);

  // 新增：详情数据状态
  const [debateData, setDebateData] = useState<DebatePanelData | null>(null);
  const [reportsData, setReportsData] = useState<ReportsPanelData | null>(null);
  const [messagesData, setMessagesData] = useState<MessagesPanelData | null>(
    null,
  );
  const [agentProgress, setAgentProgress] = useState<AgentProgressGrid | null>(
    null,
  );
  // 使用 ref 追踪详情加载状态，避免 useEffect 依赖问题
  const detailsLoadedRef = useRef(false);
  const [isDetailsLoading, setIsDetailsLoading] = useState(false);

  // 节流和去重 Refs
  const lastLogUpdateRef = useRef<number>(0);
  const pendingRefetchRef = useRef<boolean>(false);
  const logBufferRef = useRef<AnalysisLog[]>([]);

  // 任务状态节流 Refs
  const pendingTaskUpdateRef = useRef<Partial<AnalysisTask> | null>(null);
  const taskUpdateTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const isWebSocketConnectedRef = useRef(false);
  const lastResultLoadedRef = useRef<{ status: string; taskId: string } | null>(
    null,
  );

  // 🆕 降级轮询状态
  const [lastMessageTime, setLastMessageTime] = useState<number>(Date.now());
  const [isPolling, setIsPolling] = useState(false);
  const [diagnostics, setDiagnostics] = useState({
    wsConnected: false,
    messageCount: 0,
    reconnectAttempts: 0,
  });

  // 重置状态当 taskId 变化时
  useEffect(() => {
    detailsLoadedRef.current = false;
    setDebateData(null);
    setReportsData(null);
    setMessagesData(null);
    setAgentProgress(null);
    setLogs([]);
    logBufferRef.current = [];
  }, [taskId]);

  // 获取初始任务数据
  const { data: taskResponse, refetch: refetchTask } = useQuery({
    queryKey: ["task", taskId],
    queryFn: () => getTaskStatus(taskId),
    enabled: enabled && !!taskId,
    staleTime: 30000, // 30 秒内视为新鲜数据，减少重复请求
    gcTime: 5 * 60 * 1000, // 缓存 5 分钟
    refetchOnWindowFocus: false, // 页面聚焦时不强制刷新
  });

  // 使用本地状态来合并 WebSocket 和 API 数据
  const [localTask, setLocalTask] = useState<AnalysisTask | null>(null);

  // 当 API 响应更新时，同步到本地状态（保留已有的配置信息）
  useEffect(() => {
    if (taskResponse) {
      const transformedTask = transformTaskResponse(taskResponse);
      setLocalTask((prev) => {
        if (!prev) return transformedTask;
        // 保留 prev 的配置信息，只用 API 数据更新进度等动态字段
        return {
          ...transformedTask,
          ticker: prev.ticker || transformedTask.ticker,
          date: prev.date || transformedTask.date,
          config: prev.config.ticker ? prev.config : transformedTask.config,
        };
      });
    }
  }, [taskResponse]);

  const task = localTask;

  // 任务状态节流更新函数
  const queueTaskUpdate = useCallback((update: Partial<AnalysisTask>) => {
    pendingTaskUpdateRef.current = {
      ...pendingTaskUpdateRef.current,
      ...update,
    };

    if (taskUpdateTimeoutRef.current) {
      clearTimeout(taskUpdateTimeoutRef.current);
    }

    taskUpdateTimeoutRef.current = setTimeout(() => {
      setLocalTask((prev) => {
        if (!prev) return prev;
        const merged = { ...prev, ...pendingTaskUpdateRef.current };
        pendingTaskUpdateRef.current = null;
        return merged;
      });
    }, TASK_UPDATE_THROTTLE_MS);
  }, []);

  // 设置定时刷新（WebSocket 断开时的降级策略）
  useEffect(() => {
    if (!task || !enabled) return;

    let fallbackInterval: NodeJS.Timeout | null = null;

    // 仅在 WebSocket 未连接且任务运行时，使用降级轮询
    if (task.status === "running" || task.status === "pending") {
      // 如果 WebSocket 未连接，每 2 秒降级轮询一次（优化后）
      fallbackInterval = setInterval(() => {
        if (!isWebSocketConnectedRef.current) {
          console.log("🔄 WebSocket 断开，使用降级轮询获取任务状态");
          refetchTask();
        }
      }, FALLBACK_POLL_INTERVAL);
    }

    return () => {
      if (fallbackInterval) {
        clearInterval(fallbackInterval);
      }
    };
  }, [task, enabled, refetchTask]);

  // 🆕 智能降级轮询：WebSocket 连接但 5 秒无消息时启动轮询
  useEffect(() => {
    if (!task || !enabled) return;
    // 使用 ref 代替 isConnected，避免块作用域问题
    if (!isWebSocketConnectedRef.current || task.status !== "running") {
      setIsPolling(false);
      return;
    }

    const checkInterval = setInterval(() => {
      const timeSinceLastMessage = Date.now() - lastMessageTime;

      // 5 秒无消息且任务运行中，启动轮询
      if (timeSinceLastMessage > FALLBACK_POLL_TIMEOUT && !isPolling) {
        console.warn("⚠️ WebSocket 无消息超过 5 秒，启动降级轮询");
        setIsPolling(true);
      }
    }, 1000);

    return () => clearInterval(checkInterval);
  }, [task, enabled, lastMessageTime, isPolling]);

  // 🆕 降级轮询逻辑
  useEffect(() => {
    if (!isPolling || !task || task.status !== "running") {
      setIsPolling(false);
      return;
    }

    const pollInterval = setInterval(() => {
      console.log("🔄 降级轮询获取任务状态...");
      refetchTask();
    }, FALLBACK_POLL_INTERVAL);

    return () => clearInterval(pollInterval);
  }, [isPolling, task, refetchTask]);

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

  const { isConnected, subscribe, connect, disconnect } = useWebSocket({
    url: wsToken ? `${WEBSOCKET_URL}/${taskId}?token=${wsToken}` : undefined, // token 未准备好时不创建连接
    autoConnect: false, // 手动控制连接
    onConnect: () => {
      console.log("🔌 已连接到任务 WebSocket:", taskId);
      isWebSocketConnectedRef.current = true;
      setError(null);
    },
    onDisconnect: () => {
      console.log("❌ WebSocket 连接断开:", taskId);
      isWebSocketConnectedRef.current = false;
    },
    onError: (err) => {
      console.error("WebSocket 连接错误:", err);
      isWebSocketConnectedRef.current = false;
      setError("连接错误，请检查网络");
    },
  });

  // 当 token 准备好后才尝试连接
  useEffect(() => {
    if (enabled && taskId && wsToken) {
      connect();
    }
  }, [enabled, taskId, wsToken, connect]);

  // 订阅任务更新事件
  useEffect(() => {
    if (!taskId) return;

    // 任务更新（节流写入）
    const unsubscribeUpdate = subscribe(
      "task_update",
      (message: WebSocketMessage) => {
        console.log("📡 收到任务更新:", message);
        // 🆕 更新消息时间和诊断
        setLastMessageTime(Date.now());
        setIsPolling(false);
        setDiagnostics((prev) => ({
          ...prev,
          messageCount: prev.messageCount + 1,
        }));

        if (isTaskUpdatePayload(message.payload)) {
          // 使用节流队列更新，只更新进度字段，保留 API 返回的配置信息
          queueTaskUpdate({
            status: message.payload.status as AnalysisTask["status"],
            progress: message.payload.progress ?? 0,
            currentAgent: message.payload.current_agent,
          });
          // 回调传递完整对象（从 localTask 获取配置信息）
          const currentTask = localTask; // 捕获当前值，避免闭包问题
          onTaskUpdateRef.current?.({
            id: message.payload.task_id,
            status: message.payload.status as AnalysisTask["status"],
            progress: message.payload.progress ?? 0,
            currentAgent: message.payload.current_agent,
            ticker: currentTask?.ticker || "",
            date: currentTask?.date || "",
            createdAt: currentTask?.createdAt || new Date().toISOString(),
            config: currentTask?.config || {
              ticker: "",
              date: "",
              analysts: [],
              research_depth: 3,
              researchDepth: 3,
            },
            stage: currentTask?.stage,
            startedAt: currentTask?.startedAt,
            completedAt: currentTask?.completedAt,
            summary: currentTask?.summary,
            error: currentTask?.error,
            recommendation: currentTask?.recommendation,
            risk_level: currentTask?.risk_level,
            confidence_score: currentTask?.confidence_score,
            detailed_analysis: currentTask?.detailed_analysis,
            agents_results: currentTask?.agents_results,
            logs: currentTask?.logs,
            progressDetail: currentTask?.progressDetail,
          });
        }
      },
    );

    // 进度更新（节流写入）
    const unsubscribeProgress = subscribe(
      "task_progress",
      (message: WebSocketMessage) => {
        console.log("📊 收到进度更新:", message);
        // 🆕 更新消息时间和诊断
        setLastMessageTime(Date.now());
        setIsPolling(false);
        setDiagnostics((prev) => ({
          ...prev,
          messageCount: prev.messageCount + 1,
        }));

        const payload = message.payload;
        if (isProgressPayload(payload)) {
          // 使用节流队列更新，同时同步 agent_status
          queueTaskUpdate({
            progress: payload.progress,
            stage: payload.stage,
            currentAgent: payload.current_step,
            progressDetail: {
              progress: payload.progress,
              stage: payload.stage,
              agent_status: payload.agent_status,
              current_step: payload.current_step,
            },
          });
        }
      },
    );

    // 任务完成
    const unsubscribeComplete = subscribe(
      "task_complete",
      async (message: WebSocketMessage) => {
        console.log("✅ 任务完成:", message);
        // 🆕 更新消息时间和诊断
        setLastMessageTime(Date.now());
        setIsPolling(false);
        setDiagnostics((prev) => ({
          ...prev,
          messageCount: prev.messageCount + 1,
        }));

        if (isCompletePayload(message.payload)) {
          // 立即更新状态（任务完成是重要节点，不节流）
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
        onTaskCompleteRef.current?.(localTask as AnalysisTask);
      },
    );

    // 任务错误
    const unsubscribeError = subscribe(
      "task_error",
      (message: WebSocketMessage) => {
        console.error("❌ 任务错误:", message);
        // 🆕 更新消息时间和诊断
        setLastMessageTime(Date.now());
        setIsPolling(false);
        setDiagnostics((prev) => ({
          ...prev,
          messageCount: prev.messageCount + 1,
        }));

        if (isErrorPayload(message.payload)) {
          const errorMsg = message.payload.message || "任务执行出错";
          setError(errorMsg);
          refetchTask();
          onTaskErrorRef.current?.(localTask as AnalysisTask, errorMsg);
        }
      },
    );

    // 日志更新（带节流和缓冲区）
    const unsubscribeLog = subscribe(
      "log_update",
      (message: WebSocketMessage) => {
        // 节流：跳过频繁的日志更新
        const now = Date.now();
        if (now - lastLogUpdateRef.current < LOG_UPDATE_THROTTLE_MS) {
          return;
        }
        lastLogUpdateRef.current = now;

        // 🆕 更新消息时间和诊断
        setLastMessageTime(Date.now());
        setIsPolling(false);
        setDiagnostics((prev) => ({
          ...prev,
          messageCount: prev.messageCount + 1,
        }));

        if (isLogPayload(message.payload)) {
          const newLog: AnalysisLog = {
            timestamp: message.payload.timestamp,
            level: message.payload.level,
            agent: message.payload.agent,
            content: message.payload.content,
            tool_call: message.payload.tool_call?.name,
          };

          // 先添加到缓冲区
          logBufferRef.current.push(newLog);

          // 当缓冲区满或日志较少时批量更新状态
          if (logBufferRef.current.length >= 10) {
            setLogs((prev) => {
              // 限制日志数组大小
              const mergedLogs = [...prev, ...logBufferRef.current];
              logBufferRef.current = [];

              if (mergedLogs.length > MAX_LOGS) {
                return mergedLogs.slice(-MAX_LOGS);
              }
              return mergedLogs;
            });
          }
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
    // 移除 task 和 localTask 依赖，避免每次状态更新都重新订阅
    // onTaskUpdate, onTaskComplete, onTaskError, onLogUpdate 回调通过 useRef 稳定
  ]);

  // 定时刷新缓冲区中的日志
  useEffect(() => {
    const flushInterval = setInterval(() => {
      if (logBufferRef.current.length > 0) {
        setLogs((prev) => {
          const mergedLogs = [...prev, ...logBufferRef.current];
          logBufferRef.current = [];

          if (mergedLogs.length > MAX_LOGS) {
            return mergedLogs.slice(-MAX_LOGS);
          }
          return mergedLogs;
        });
      }
    }, 1000); // 每秒刷新一次缓冲区

    return () => clearInterval(flushInterval);
  }, []);

  // 任务完成后断开 WebSocket 连接
  useEffect(() => {
    if (task && (task.status === "success" || task.status === "failed")) {
      // 延迟断开，让最后的更新完成
      const disconnectTimeout = setTimeout(() => {
        disconnect();
      }, 1000);

      return () => clearTimeout(disconnectTimeout);
    }
  }, [task?.status, disconnect]);

  // 当任务完成或失败时，获取最终结果（使用 ref 避免重复加载）
  useEffect(() => {
    const currentStatus = task?.status;
    const shouldLoad =
      currentStatus === "success" || currentStatus === "failed";

    // 避免重复加载相同状态
    if (
      shouldLoad &&
      lastResultLoadedRef.current?.taskId === taskId &&
      lastResultLoadedRef.current?.status === currentStatus
    ) {
      return;
    }

    if (shouldLoad && task) {
      lastResultLoadedRef.current = { status: currentStatus, taskId };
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
  }, [taskId]); // 只依赖 taskId，避免 task 对象变化触发

  // ==================== 任务完成后加载详情数据 ====================
  useEffect(() => {
    // 使用 ref 追踪加载状态，避免重复加载
    if (!task || task.status !== "success" || detailsLoadedRef.current) {
      return;
    }

    const loadDetails = async () => {
      detailsLoadedRef.current = true;
      setIsDetailsLoading(true);
      try {
        const result = await getTaskResult(taskId);
        console.log("📄 加载详情数据:", result);

        // 构建辩论数据
        if (result.investment_debate_state || result.risk_debate_state) {
          const debate: DebatePanelData = {};
          if (result.investment_debate_state) {
            debate.investment = {
              bull: parseHistoryToItems(
                result.investment_debate_state.bull_history,
              ),
              bear: parseHistoryToItems(
                result.investment_debate_state.bear_history,
              ),
              judge: result.investment_debate_state.judge_decision,
              count: result.investment_debate_state.count,
            };
          }
          if (result.risk_debate_state) {
            debate.risk = {
              risky: parseHistoryToItems(
                result.risk_debate_state.risky_history,
              ),
              safe: parseHistoryToItems(result.risk_debate_state.safe_history),
              neutral: parseHistoryToItems(
                result.risk_debate_state.neutral_history,
              ),
              judge: result.risk_debate_state.judge_decision,
              count: result.risk_debate_state.count,
            };
          }
          setDebateData(debate);
        }

        // 构建报告数据
        const reports: ReportsPanelData["reports"] = [];
        if (result.market_report) {
          reports.push({
            type: "market",
            title: "市场分析报告",
            content: result.market_report,
          });
        }
        if (result.sentiment_report) {
          reports.push({
            type: "sentiment",
            title: "情绪分析报告",
            content: result.sentiment_report,
          });
        }
        if (result.news_report) {
          reports.push({
            type: "news",
            title: "新闻分析报告",
            content: result.news_report,
          });
        }
        if (result.fundamentals_report) {
          reports.push({
            type: "fundamentals",
            title: "基本面分析报告",
            content: result.fundamentals_report,
          });
        }
        if (result.investment_plan) {
          reports.push({
            type: "investment",
            title: "投资计划",
            content: result.investment_plan,
          });
        }
        if (result.trader_investment_plan) {
          reports.push({
            type: "trader",
            title: "交易员投资计划",
            content: result.trader_investment_plan,
          });
        }
        if (reports.length > 0) {
          setReportsData({ reports });
        }

        // 构建消息数据
        if (result.messages && result.messages.length > 0) {
          setMessagesData({ messages: result.messages });
        }
      } catch (err) {
        console.error("加载详情数据失败:", err);
      } finally {
        setIsDetailsLoading(false);
      }
    };

    loadDetails();
  }, [task?.status, taskId]);

  return {
    task,
    progress,
    logs,
    isConnected,
    error,
    refetch: async () => {
      // 请求去重：跳过进行中的请求
      if (pendingRefetchRef.current) {
        return;
      }
      pendingRefetchRef.current = true;
      try {
        await refetchTask();
      } finally {
        pendingRefetchRef.current = false;
      }
    },
    // 详情数据
    debateData,
    reportsData,
    messagesData,
    agentProgress,
    isDetailsLoading,
    // 降级轮询和诊断状态
    lastMessageTime,
    isPolling,
    diagnostics,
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
