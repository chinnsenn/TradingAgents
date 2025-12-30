/**
 * 实时任务监控 Hook
 * 通过 WebSocket 实时监听任务状态更新
 * 使用后端 GraphEvent 格式
 */

import { useEffect, useState, useRef, useCallback } from "react";
import { useWebSocket } from "./useWebSocket";
import type {
  FrontendWebSocketMessage,
  ProgressPayload,
  TaskUpdatePayload,
  CompletePayload,
  ErrorPayload,
  LogPayload,
  FrontendEventType,
} from "@/lib/websocket/adapter";
import type {
  AnalysisTask,
  AnalysisProgress,
  AnalysisLog,
  AnalysisStage,
  DebatePanelData,
  ReportsPanelData,
  MessagesPanelData,
  AgentProgressGrid,
} from "@/types/analysis";
import { TOTAL_AGENTS_COUNT } from "@/lib/constants/agents";
import {
  getTaskStatus,
  getTaskResult,
  transformTaskResponse,
  getWebSocketToken,
} from "@/lib/api/analysis";
import { useQuery } from "@tanstack/react-query";
import { MessagePriorityQueue } from "@/lib/websocket/priorityQueue";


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
  debateData: DebatePanelData | null;
  reportsData: ReportsPanelData | null;
  messagesData: MessagesPanelData | null;
  agentProgress: AgentProgressGrid | null;
  isDetailsLoading: boolean;
  lastMessageTime: number;
  finalDecision: string | null;
}

const WEBSOCKET_URL =
  process.env.NEXT_PUBLIC_WS_URL || "ws://localhost:8000/api/v1/ws";

// ==================== 类型守卫 ====================

function isProgressPayload(data: unknown): data is ProgressPayload {
  if (!data || typeof data !== "object") return false;
  const payload = data as Record<string, unknown>;
  return (
    typeof payload.stage === "string" &&
    typeof payload.progress === "number" &&
    typeof payload.agent_status === "object" &&
    payload.agent_status !== null
  );
}

function isTaskUpdatePayload(data: unknown): data is TaskUpdatePayload {
  if (!data || typeof data !== "object") return false;
  const payload = data as Record<string, unknown>;
  return typeof payload.status === "string";
}

function isCompletePayload(data: unknown): data is CompletePayload {
  if (!data || typeof data !== "object") return false;
  const payload = data as Record<string, unknown>;
  return typeof payload.final_decision === "string";
}

function isErrorPayload(data: unknown): data is ErrorPayload {
  if (!data || typeof data !== "object") return false;
  const payload = data as Record<string, unknown>;
  return (
    typeof payload.code === "string" &&
    typeof payload.message === "string" &&
    typeof payload.recoverable === "boolean"
  );
}

function isLogPayload(data: unknown): data is LogPayload {
  if (!data || typeof data !== "object") return false;
  const payload = data as Record<string, unknown>;
  return (
    (typeof payload.timestamp === "string" || typeof payload.timestamp === "number") &&
    typeof payload.level === "string" &&
    typeof payload.agent === "string" &&
    typeof payload.content === "string"
  );
}

// ==================== 辅助函数 ====================

// 节点名称统一映射
function normalizeAgentName(name: string): string {
  const nameMap: Record<string, string> = {
    market_analyst: "Market Analyst",
    social_analyst: "Social Analyst",
    news_analyst: "News Analyst",
    fundamentals_analyst: "Fundamentals Analyst",
    bull_researcher: "Bull Researcher",
    bear_researcher: "Bear Researcher",
    research_manager: "Research Manager",
    trader: "Trader",
    risky_analyst: "Risky Analyst",
    neutral_analyst: "Neutral Analyst",
    safe_analyst: "Safe Analyst",
    risk_judge: "Risk Judge",
  };

  // 1. 精确匹配
  if (nameMap[name]) {
    return nameMap[name];
  }

  // 2. 大小写不敏感匹配
  const lowerName = name.toLowerCase();
  for (const [key, value] of Object.entries(nameMap)) {
    if (key.toLowerCase() === lowerName) {
      return value;
    }
  }

  // 3. 下划线转空格匹配
  const spacedName = name.replace(/_/g, " ");
  // 尝试直接匹配 spacedName 或其 key
  if (nameMap[spacedName]) {
    return nameMap[spacedName];
  }

  // 4. 尝试反向查找 (Value -> Value)
  const existingValue = Object.values(nameMap).find(v => v === name);
  if (existingValue) return existingValue;

  // 5. 降级：返回原始名称
  // console.warn(`[Agent] 未知的 Agent 名称: ${name}`);
  return name;
}

function buildAnalysisProgress(
  taskId: string,
  payload: ProgressPayload,
): AnalysisProgress {
  let currentAgent = "准备中";
  if (payload.current_step) {
    currentAgent = payload.current_step;
  } else if (payload.agent_status) {
    for (const [agent, status] of Object.entries(payload.agent_status)) {
      if (status === "in_progress") {
        currentAgent = agent;
        break;
      }
    }
  }

  const completedCount = Object.entries(payload.agent_status).filter(
    ([, s]) => s === "completed",
  ).length;
  const agentStatus = `${completedCount}/${TOTAL_AGENTS_COUNT} 完成`;

  return {
    taskId,
    stage: payload.stage,
    progress: payload.progress,
    currentAgent,
    agentStatus,
  };
}

function parseHistoryToItems(
  history: string,
): Array<{ speaker: string; content: string }> {
  if (!history) return [];
  const items: Array<{ speaker: string; content: string }> = [];
  const lines = history.split("\n").filter((line) => line.trim());

  const speakerPatterns = [
    "Bull Analyst:",
    "Bear Analyst:",
    "Risky Analyst:",
    "Safe Analyst:",
    "Neutral Analyst:",
    "Risk Judge:",
    "Unknown:",
  ];

  for (const line of lines) {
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
      items.push({ speaker: matchedSpeaker, content });
    } else if (line.includes(":")) {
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

// ==================== 常量 ====================

const LOG_UPDATE_THROTTLE_MS = 50;
const MAX_LOGS = 1000;
const LOG_BUFFER_SIZE = 50;
const TASK_UPDATE_THROTTLE_MS = 50;
const RECONNECT_INTERVAL = 1000;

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

  // 使用 ref 存储回调
  const onTaskUpdateRef = useRef(onTaskUpdate);
  const onTaskCompleteRef = useRef(onTaskComplete);
  const onTaskErrorRef = useRef(onTaskError);
  const onLogUpdateRef = useRef(onLogUpdate);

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

  const [debateData, setDebateData] = useState<DebatePanelData | null>(null);
  const [reportsData, setReportsData] = useState<ReportsPanelData | null>(null);
  const [messagesData, setMessagesData] = useState<MessagesPanelData | null>(
    null,
  );
  const [agentProgress, setAgentProgress] = useState<AgentProgressGrid | null>(
    null,
  );
  const detailsLoadedRef = useRef(false);
  const [isDetailsLoading, setIsDetailsLoading] = useState(false);

  const lastLogUpdateRef = useRef<number>(0);
  const pendingRefetchRef = useRef<boolean>(false);
  const logBufferRef = useRef<AnalysisLog[]>([]);

  const pendingTaskUpdateRef = useRef<Partial<AnalysisTask> | null>(null);
  const taskUpdateTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const isWebSocketConnectedRef = useRef(false);
  const lastResultLoadedRef = useRef<{ status: string; taskId: string } | null>(
    null,
  );

  const [lastMessageTime, setLastMessageTime] = useState<number>(Date.now());
  const [lastProgress, setLastProgress] = useState<number>(0);
  const [finalDecision, setFinalDecision] = useState<string | null>(null);

  const priorityQueueRef = useRef(new MessagePriorityQueue());
  const lastSyncTimestampRef = useRef<number>(Date.now());



  // 重置状态当 taskId 变化时
  useEffect(() => {
    detailsLoadedRef.current = false;
    setDebateData(null);
    setReportsData(null);
    setMessagesData(null);
    setAgentProgress(null);
    setFinalDecision(null);
    setLogs([]);
    logBufferRef.current = [];
  }, [taskId]);

  // 获取初始任务数据
  const { data: taskResponse, refetch: refetchTask } = useQuery({
    queryKey: ["task", taskId],
    queryFn: () => getTaskStatus(taskId),
    enabled: enabled && !!taskId,
    staleTime: 30000,
    gcTime: 5 * 60 * 1000,
    refetchOnWindowFocus: false,
  });

  const [localTask, setLocalTask] = useState<AnalysisTask | null>(null);

  useEffect(() => {
    if (taskResponse) {
      const transformedTask = transformTaskResponse(taskResponse);
      setLocalTask((prev) => {
        if (!prev) return transformedTask;
        return {
          ...transformedTask,
          // Preserve client-side state if needed, but allow config updates
          // config: transformedTask.config, // Always use latest config
        };
      });
    }
  }, [taskResponse]);

  const task = localTask;

  // 使用 ref 追踪最新 task 状态，避免由于 localTask 变化导致频繁重新订阅
  const localTaskRef = useRef<AnalysisTask | null>(localTask);
  useEffect(() => {
    localTaskRef.current = localTask;
  }, [localTask]);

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

  const progress: AnalysisProgress | null = task
    ? {
      taskId: task.id,
      stage: task.stage || "analyst_team",
      progress: task.progress,
      currentAgent: task.currentAgent || "准备中",
      agentStatus: task.status === "running" ? "正在执行分析..." : "等待中",
    }
    : null;

  const [wsToken, setWsToken] = useState<string | null>(null);

  useEffect(() => {
    if (enabled && taskId) {
      getWebSocketToken(taskId)
        .then((response) => {
          setWsToken(response.token);
        })
        .catch((err) => {
          console.error("获取 WebSocket 令牌失败:", err);
          setWsToken(null);
        });
    }
  }, [taskId, enabled]);

  const { isConnected, subscribe, connect, disconnect, reconnect } =
    useWebSocket({
      url: wsToken ? `${WEBSOCKET_URL}/${taskId}?token=${wsToken}` : undefined,
      autoConnect: false,
      onConnect: () => {
        console.log("[WS] 已连接到任务:", taskId);
        isWebSocketConnectedRef.current = true;
        setError(null);
        // 在连接成功时立即注册订阅
        registerSubscriptions();
      },
      onDisconnect: () => {
        console.log("[WS] 连接断开:", taskId);
        isWebSocketConnectedRef.current = false;
      },
      onError: (err) => {
        console.error("[WS] 连接错误:", err);
        isWebSocketConnectedRef.current = false;
        setError("连接错误，请检查网络");
      },
      onReconnect: () => {
        console.log("[WS] 重连触发，重新注册订阅");
        registerSubscriptions();
        refetchTask();
      },
    });

  // 存储取消订阅函数
  const unsubscribersRef = useRef<(() => void)[]>([]);

  // 统一消息处理逻辑
  const processMessage = useCallback(async (message: FrontendWebSocketMessage) => {
    switch (message.type) {
      case "task_update":
        if (isTaskUpdatePayload(message.payload)) {
          const payload = message.payload;
          queueTaskUpdate({
            status: payload.status as AnalysisTask["status"],
            progress: payload.progress ?? 0,
            currentAgent: payload.current_agent ?? undefined,
          });

          const currentTask = localTaskRef.current;
          onTaskUpdateRef.current?.({
            id: taskId,
            status: payload.status as AnalysisTask["status"],
            progress: payload.progress ?? 0,
            currentAgent: payload.current_agent ?? undefined,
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
        break;

      case "task_progress":
        const progressPayload = message.payload;
        if (isProgressPayload(progressPayload)) {
          queueTaskUpdate({
            progress: progressPayload.progress,
            stage: progressPayload.stage,
            currentAgent: progressPayload.current_step ?? undefined,
            progressDetail: {
              progress: progressPayload.progress,
              stage: progressPayload.stage,
              agent_status: progressPayload.agent_status,
              current_step: progressPayload.current_step ?? undefined,
            },
          });
        }
        break;

      case "task_complete":
        if (isCompletePayload(message.payload)) {
          let finalizedTask: AnalysisTask | null = localTaskRef.current;
          try {
            const result = await getTaskResult(taskId);
            console.log("[WS] 获取到完整任务结果:", result);

            setLocalTask((prev) => {
              if (!prev) return prev;
              const updated = {
                ...prev,
                status: "success" as const,
                progress: 100,
                recommendation: result.recommendation,
                summary: result.summary, // Update summary from result
                risk_level: result.risk_level,
                confidence_score: result.confidence_score,
              };
              finalizedTask = updated;
              return updated;
            });
            // Refetch task to ensure we have the latest config (LLM/Cost) from backend
            refetchTask();
          } catch (err) {
            console.error("获取任务结果失败:", err);
            setLocalTask((prev) => {
              if (!prev) return prev;
              const updated = { ...prev, status: "success" as const, progress: 100 };
              finalizedTask = updated;
              return updated;
            });
          }
          if (finalizedTask) {
            onTaskCompleteRef.current?.(finalizedTask);
          }
        } else {
          if (localTaskRef.current) {
            onTaskCompleteRef.current?.(localTaskRef.current);
          }
        }
        break;

      case "task_error":
        if (isErrorPayload(message.payload)) {
          const errorMsg = message.payload.message || "任务执行出错";
          setError(errorMsg);
          refetchTask();
          if (localTaskRef.current) {
            onTaskErrorRef.current?.(localTaskRef.current, errorMsg);
          }
        }
        break;

      case "log_update":
        if (isLogPayload(message.payload)) {
          const newLog: AnalysisLog = {
            timestamp:
              typeof message.payload.timestamp === "number"
                ? new Date(message.payload.timestamp).toISOString()
                : message.payload.timestamp,
            level: message.payload.level,
            agent: message.payload.agent,
            content: message.payload.content,
          };

          logBufferRef.current.push(newLog);

          if (logBufferRef.current.length >= LOG_BUFFER_SIZE) {
            setLogs((prev) => {
              const mergedLogs = [...prev, ...logBufferRef.current];
              logBufferRef.current = [];

              if (mergedLogs.length > MAX_LOGS) {
                return mergedLogs.slice(-MAX_LOGS);
              }
              return mergedLogs;
            });
          }
        }
        break;
    }
  }, [taskId, queueTaskUpdate, refetchTask]);

  // 消息处理循环
  useEffect(() => {
    const processLoop = async () => {
      const message = priorityQueueRef.current.dequeue();
      if (message) {
        await processMessage(message);
        // 如果有消息，立即处理下一个，处理完所有高优先级的
        processLoop();
      }
    };

    const interval = setInterval(processLoop, 50);
    return () => clearInterval(interval);
  }, [processMessage]);

  // 离线数据同步机制
  useEffect(() => {
    if (isConnected && taskId) {
      console.log(`[Sync] 开始同步离线数据 (since ${lastSyncTimestampRef.current})`);
      const syncMissedData = async () => {
        try {
          const response = await fetch(`/api/v1/analysis/events/${taskId}?since=${lastSyncTimestampRef.current}`);
          if (response.ok) {
            const events = await response.json();
            if (Array.isArray(events) && events.length > 0) {
              console.log(`[Sync] 获取到 ${events.length} 个离线事件`);
              events.forEach((event: any) => {
                priorityQueueRef.current.enqueue(event);
              });
            }
          }
        } catch (e) {
          console.error("同步数据失败:", e);
        }
        lastSyncTimestampRef.current = Date.now();
      };
      syncMissedData();
    }
  }, [isConnected, taskId]);

  // 注册所有订阅
  const registerSubscriptions = useCallback(() => {

    // 先清理旧订阅
    unsubscribersRef.current.forEach((unsub) => unsub());
    unsubscribersRef.current = [];

    console.log("[WS] 注册事件订阅");

    // 统一订阅处理辅助函数
    const handleSubscription = (eventType: FrontendEventType) => {
      return subscribe(eventType, (message: FrontendWebSocketMessage) => {
        // Log immediately for debugging
        if (eventType === "task_error") {
          console.error(`[WS] ${eventType}:`, message);
        } else {
          console.log(`[WS] ${eventType}:`, message);
        }
        setLastMessageTime(Date.now());
        lastSyncTimestampRef.current = Date.now();
        // Enqueue to priority queue
        priorityQueueRef.current.enqueue(message);
      });
    };

    unsubscribersRef.current.push(handleSubscription("task_update" as FrontendEventType));
    unsubscribersRef.current.push(handleSubscription("task_progress" as FrontendEventType));
    unsubscribersRef.current.push(handleSubscription("task_complete" as FrontendEventType));
    unsubscribersRef.current.push(handleSubscription("task_error" as FrontendEventType));
    unsubscribersRef.current.push(handleSubscription("log_update" as FrontendEventType));

    console.log("[WS] 已注册", unsubscribersRef.current.length, "个订阅");
  }, [subscribe]);


  // 添加连接触发
  useEffect(() => {
    if (enabled && taskId && wsToken) {
      connect();
    }
  }, [enabled, taskId, wsToken, connect]);

  // 定时刷新日志缓冲区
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
    }, 1000);

    return () => clearInterval(flushInterval);
  }, []);

  // 任务完成时断开连接
  useEffect(() => {
    if (task && (task.status === "success" || task.status === "failed")) {
      const disconnectTimeout = setTimeout(() => {
        disconnect();
      }, 1000);

      return () => clearTimeout(disconnectTimeout);
    }
  }, [task?.status, disconnect]);

  // ==================== 🆕 轮询降级机制 ====================
  // 当 WebSocket 断开或进度停滞时，启用轮询降级
  useEffect(() => {
    // WebSocket 断开时启用轮询
    if (!isConnected && taskId && task?.status === "running") {
      const pollInterval = setInterval(() => {
        refetchTask();
      }, 5000); // 每 5 秒轮询一次

      return () => clearInterval(pollInterval);
    }
  }, [isConnected, taskId, task?.status, refetchTask]);

  // 进度停滞检测：10 秒无更新时触发轮询
  useEffect(() => {
    const currentProgress = task?.progress ?? 0;

    if (task?.status === "running" && currentProgress === lastProgress) {
      const stagnatedTimeout = setTimeout(() => {
        console.log("[WS] 进度停滞，触发轮询刷新");
        refetchTask();
      }, 10000); // 10 秒停滞则刷新

      return () => clearTimeout(stagnatedTimeout);
    }
    // 进度更新时记录新值
    if (task?.status === "running") {
      setLastProgress(currentProgress);
    }
  }, [task?.progress, task?.status, lastProgress, refetchTask]);

  // 任务完成时获取最终结果
  useEffect(() => {
    const currentStatus = task?.status;
    const shouldLoad =
      currentStatus === "success" || currentStatus === "failed";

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
            console.log("[WS] 获取到任务结果:", result);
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
  }, [taskId, task?.status]);

  // 任务完成后加载详情数据（成功或失败都加载）
  useEffect(() => {
    if (
      !task ||
      (task.status !== "success" && task.status !== "failed") ||
      detailsLoadedRef.current
    ) {
      return;
    }

    const loadDetails = async () => {
      detailsLoadedRef.current = true;
      setIsDetailsLoading(true);
      try {
        const result = await getTaskResult(taskId);
        console.log("[WS] 加载详情数据:", result);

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

        // 设置最终决策
        if (result.final_trade_decision) {
          setFinalDecision(result.final_trade_decision);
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
    debateData,
    reportsData,
    messagesData,
    agentProgress,
    isDetailsLoading,
    lastMessageTime,
    finalDecision,
  };
}

/**
 * 批量任务实时监控 Hook
 */
export function useRealtimeTasks(taskIds: string[]) {
  const [tasks, setTasks] = useState<Map<string, AnalysisTask>>(new Map());
  const [isConnected, setIsConnected] = useState(false);

  const { subscribe } = useWebSocket({
    url: `${WEBSOCKET_URL} / tasks`,
    autoConnect: taskIds.length > 0,
    onConnect: () => setIsConnected(true),
    onDisconnect: () => setIsConnected(false),
  });

  useEffect(() => {
    if (taskIds.length === 0) return;

    const unsubscribeUpdate = subscribe(
      "task_update" as FrontendEventType,
      (message: FrontendWebSocketMessage) => {
        if (isTaskUpdatePayload(message.payload)) {
          const payload = message.payload as TaskUpdatePayload;
          const updatedTask: AnalysisTask = {
            id: message.task_id,
            status: payload.status as AnalysisTask["status"],
            progress: payload.progress ?? 0,
            currentAgent: payload.current_agent ?? undefined,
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
            updated.set(message.task_id, updatedTask);
            return updated;
          });
        }
      },
    );

    const unsubscribeComplete = subscribe(
      "task_complete" as FrontendEventType,
      (message: FrontendWebSocketMessage) => {
        if (isCompletePayload(message.payload)) {
          const completedTask: AnalysisTask = {
            id: message.task_id,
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
            updated.set(message.task_id, completedTask);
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
