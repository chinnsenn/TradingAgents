/**
 * 实时任务监控 Hook
 * 通过 WebSocket 实时监听任务状态更新
 */

import { useEffect, useState } from 'react';
import { useWebSocket } from './useWebSocket';
import { WebSocketMessage } from '@/lib/websocket/connection';
import { AnalysisTask, AnalysisProgress, AnalysisLog } from '@/types/analysis';
import { getTaskStatus, getTaskResult, transformTaskResponse, getWebSocketToken, AnalysisResultResponse } from '@/lib/api/analysis';
import { useQuery } from '@tanstack/react-query';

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

const WEBSOCKET_URL = process.env.NEXT_PUBLIC_WS_URL || 'ws://localhost:8000/api/v1/ws';

export function useRealtimeTask(options: UseRealtimeTaskOptions): UseRealtimeTaskReturn {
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
  const {
    data: taskResponse,
    refetch: refetchTask,
  } = useQuery({
    queryKey: ['task', taskId],
    queryFn: () => getTaskStatus(taskId),
    enabled: enabled && !!taskId,
  });

  // 使用本地状态来合并WebSocket和API数据
  const [localTask, setLocalTask] = useState<AnalysisTask | null>(null);

  // 当API响应更新时，同步到本地状态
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
    if (task.status === 'running' || task.status === 'pending') {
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
  const progress: AnalysisProgress | null = task ? {
    taskId: task.id,
    stage: task.stage || 'analyst_team',
    progress: task.progress,
    currentAgent: task.currentAgent || '准备中',
    agentStatus: task.status === 'running' ? '正在执行分析...' : '等待中',
  } : null;

  // WebSocket 连接
  const [wsToken, setWsToken] = useState<string | null>(null);

  // 获取 WebSocket 令牌
  useEffect(() => {
    if (enabled && taskId) {
      getWebSocketToken(taskId)
        .then(response => {
          setWsToken(response.token);
        })
        .catch(error => {
          console.error('获取 WebSocket 令牌失败:', error);
          // 即使令牌获取失败，也要尝试连接 WebSocket（可能服务器端支持无令牌连接）
          setWsToken(null);
        });
    }
  }, [taskId, enabled]);

  const {
    isConnected,
    subscribe,
    connect,
  } = useWebSocket({
    url: wsToken ? `${WEBSOCKET_URL}/${taskId}?token=${wsToken}` : `${WEBSOCKET_URL}/${taskId}`,
    autoConnect: false, // 手动控制连接
    onConnect: () => {
      console.log('🔌 已连接到任务 WebSocket:', taskId);
      setError(null);
    },
    onError: (err) => {
      console.error('WebSocket 连接错误:', err);
      setError('连接错误，请检查网络');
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

    const unsubscribeUpdate = subscribe('task_update', (message: WebSocketMessage) => {
      console.log('📡 收到任务更新:', message);
      // 优化：使用 WebSocket 数据更新本地状态
      const updatedTask = message.data as unknown as AnalysisTask;
      setLocalTask(updatedTask);
      onTaskUpdate?.(updatedTask);
    });

    const unsubscribeProgress = subscribe('task_progress', (message: WebSocketMessage) => {
      console.log('📊 收到进度更新:', message);
      // 更新本地任务状态
      const progressData = message.data as unknown as AnalysisProgress;
      setLocalTask(prev => {
        if (!prev) return prev;
        return {
          ...prev,
          progress: progressData.progress,
          stage: progressData.stage,
          currentAgent: progressData.currentAgent
        };
      });
    });

    const unsubscribeComplete = subscribe('task_complete', async (message: WebSocketMessage) => {
      console.log('✅ 任务完成:', message);

      // 获取完整任务结果
      try {
        const result = await getTaskResult(taskId);
        console.log('📄 获取到完整任务结果:', result);

        // 使用结果更新本地任务状态
        setLocalTask(prev => {
          if (!prev) return prev;
          return {
            ...prev,
            status: 'success',
            progress: 100,
            recommendation: result.recommendation,
            risk_level: result.risk_level,
            confidence_score: result.confidence_score,
            detailed_analysis: result.detailed_analysis,
            agents_results: result.agents_results,
            // 如果有日志数据，添加到任务中
            logs: result.logs as unknown as AnalysisLog[] || [],
          };
        });

        // 同步更新 logs 状态
        if (result.logs && Array.isArray(result.logs) && result.logs.length > 0) {
          setLogs(result.logs as unknown as AnalysisLog[]);
          onLogUpdate?.(result.logs as unknown as AnalysisLog[]);
        }
      } catch (err) {
        console.error('获取任务结果失败:', err);
        // 即使失败也要更新状态
        setLocalTask(prev => {
          if (!prev) return prev;
          return { ...prev, status: 'success', progress: 100 };
        });
      }

      // 调用回调
      onTaskComplete?.(message.data as unknown as AnalysisTask);
    });

    const unsubscribeError = subscribe('task_error', (message: WebSocketMessage) => {
      console.error('❌ 任务错误:', message);
      // 使用类型断言访问错误信息
      const errorData = message.data as { error?: string };
      const errorMsg = errorData.error || '任务执行出错';
      setError(errorMsg);
      // 发生错误时也应刷新任务状态
      refetchTask();
      onTaskError?.(message.data as unknown as AnalysisTask, errorMsg);
    });

    const unsubscribeLog = subscribe('log_update', (message: WebSocketMessage) => {
      console.log('📝 收到日志更新:', message);
      // 使用函数式 setState，确保获取最新状态，避免闭包陷阱
      // 使用双重类型断言确保日志数据格式正确
      setLogs(prev => {
        const newLogs = [...prev, message.data as unknown as AnalysisLog];
        onLogUpdate?.(newLogs); // 使用更新后的日志数组
        return newLogs;
      });
    });

    return () => {
      unsubscribeUpdate();
      unsubscribeProgress();
      unsubscribeComplete();
      unsubscribeError();
      unsubscribeLog();
    };
  }, [taskId, subscribe, refetchTask, onTaskUpdate, onTaskComplete, onTaskError, onLogUpdate]);

  // 当任务完成或失败时，获取最终结果
  useEffect(() => {
    if (task && (task.status === 'success' || task.status === 'failed')) {
      getTaskResult(taskId).then(result => {
        if (result) {
          console.log('📄 获取到任务结果:', result);
          // 同步结果数据到本地状态
          setLocalTask(prev => {
            if (!prev) return prev;
            return {
              ...prev,
              recommendation: result.recommendation || prev.recommendation,
              risk_level: result.risk_level || prev.risk_level,
              confidence_score: result.confidence_score || prev.confidence_score,
              detailed_analysis: result.detailed_analysis || prev.detailed_analysis,
              agents_results: result.agents_results || prev.agents_results,
            };
          });
          // 如果有日志数据，同步到 logs 状态
          if (result.logs && Array.isArray(result.logs) && result.logs.length > 0) {
            setLogs(result.logs as unknown as AnalysisLog[]);
            onLogUpdate?.(result.logs as unknown as AnalysisLog[]);
          }
        }
      }).catch(err => {
        console.error('获取任务结果失败:', err);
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

  const {
    subscribe,
  } = useWebSocket({
    url: `${WEBSOCKET_URL}/tasks`,
    autoConnect: taskIds.length > 0,
    onConnect: () => setIsConnected(true),
    onDisconnect: () => setIsConnected(false),
  });

  useEffect(() => {
    if (taskIds.length === 0) return;

    const unsubscribeUpdate = subscribe('task_update', (message: WebSocketMessage) => {
      setTasks(prev => {
        const updated = new Map(prev);
        // 使用双重类型断言
        updated.set(message.taskId, message.data as unknown as AnalysisTask);
        return updated;
      });
    });

    const unsubscribeComplete = subscribe('task_complete', (message: WebSocketMessage) => {
      setTasks(prev => {
        const updated = new Map(prev);
        // 使用双重类型断言
        updated.set(message.taskId, message.data as unknown as AnalysisTask);
        return updated;
      });
    });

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
