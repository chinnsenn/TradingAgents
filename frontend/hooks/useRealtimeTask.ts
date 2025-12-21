/**
 * 实时任务监控 Hook
 * 通过 WebSocket 实时监听任务状态更新
 */

import { useEffect, useState, useCallback, useRef } from 'react';
import { useWebSocket } from './useWebSocket';
import { WebSocketMessage } from '@/lib/websocket/connection';
import { AnalysisTask, AnalysisProgress, AnalysisLog } from '@/types/analysis';
import { getTaskStatus, getTaskResult, transformTaskResponse } from '@/lib/api/analysis';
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

const WEBSOCKET_URL = process.env.NEXT_PUBLIC_WS_URL || 'ws://localhost:8000/ws';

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

  // 转换响应为内部格式
  const task = taskResponse ? transformTaskResponse(taskResponse) : null;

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
  const {
    isConnected,
    connect,
    disconnect,
    subscribe,
  } = useWebSocket({
    url: `${WEBSOCKET_URL}/${taskId}`,
    autoConnect: enabled && !!taskId,
    onConnect: () => {
      console.log('🔌 已连接到任务 WebSocket:', taskId);
      setError(null);
    },
    onError: (err) => {
      console.error('WebSocket 连接错误:', err);
      setError('连接错误，请检查网络');
    },
  });

  // 订阅任务更新事件
  useEffect(() => {
    if (!taskId) return;

    const unsubscribeUpdate = subscribe('task_update', (message: WebSocketMessage) => {
      console.log('📡 收到任务更新:', message);
      refetchTask();
      onTaskUpdate?.(message.data);
    });

    const unsubscribeProgress = subscribe('task_progress', (message: WebSocketMessage) => {
      console.log('📊 收到进度更新:', message);
      refetchTask();
    });

    const unsubscribeComplete = subscribe('task_complete', (message: WebSocketMessage) => {
      console.log('✅ 任务完成:', message);
      refetchTask();
      onTaskComplete?.(message.data);
    });

    const unsubscribeError = subscribe('task_error', (message: WebSocketMessage) => {
      console.error('❌ 任务错误:', message);
      setError(message.data.error || '任务执行出错');
      refetchTask();
      onTaskError?.(message.data, message.data.error);
    });

    const unsubscribeLog = subscribe('log_update', (message: WebSocketMessage) => {
      console.log('📝 收到日志更新:', message);
      setLogs(prev => [...prev, message.data]);
      onLogUpdate?.([...logs, message.data]);
    });

    return () => {
      unsubscribeUpdate();
      unsubscribeProgress();
      unsubscribeComplete();
      unsubscribeError();
      unsubscribeLog();
    };
  }, [taskId, subscribe, refetchTask, onTaskUpdate, onTaskComplete, onTaskError, onLogUpdate, logs]);

  // 组件卸载时清理
  useEffect(() => {
    return () => {
      disconnect();
    };
  }, [disconnect]);

  // 当任务完成或失败时，获取最终结果
  useEffect(() => {
    if (task && (task.status === 'success' || task.status === 'failed')) {
      getTaskResult(taskId).then(result => {
        if (result) {
          console.log('📄 获取到任务结果:', result);
        }
      }).catch(err => {
        console.error('获取任务结果失败:', err);
      });
    }
  }, [task, taskId]);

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
    connect,
    disconnect,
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
        updated.set(message.taskId, message.data);
        return updated;
      });
    });

    const unsubscribeComplete = subscribe('task_complete', (message: WebSocketMessage) => {
      setTasks(prev => {
        const updated = new Map(prev);
        updated.set(message.taskId, message.data);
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
