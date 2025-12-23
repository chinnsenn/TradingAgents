/**
 * 分析任务相关 hooks
 * 基于 TanStack Query 实现数据获取和缓存
 */

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import {
  startAnalysis,
  getTaskStatus,
  getTaskResult,
  cancelTask,
  getTasks,
  getHistory,
  transformTaskResponse,
  type StartAnalysisRequest,
  type TasksQueryParams,
  type HistoryQueryParams,
} from '@/lib/api/analysis'
import type { AnalysisTask } from '@/types/analysis'

// ==================== Query Keys ====================

export const analysisKeys = {
  all: ['analysis'] as const,
  tasks: () => [...analysisKeys.all, 'tasks'] as const,
  tasksList: (params: TasksQueryParams) => [...analysisKeys.tasks(), params] as const,
  task: (id: string) => [...analysisKeys.all, 'task', id] as const,
  taskResult: (id: string) => [...analysisKeys.all, 'result', id] as const,
  history: () => [...analysisKeys.all, 'history'] as const,
  historyList: (params: HistoryQueryParams) => [...analysisKeys.history(), params] as const,
}

// ==================== 任务列表 ====================

/**
 * 获取任务列表
 */
export function useTasksQuery(params: TasksQueryParams = {}) {
  return useQuery({
    queryKey: analysisKeys.tasksList(params),
    queryFn: async () => {
      const response = await getTasks(params)
      return {
        ...response,
        items: response.items.map(transformTaskResponse),
      }
    },
    // 任务列表每30秒自动刷新
    refetchInterval: 30000,
  })
}

// ==================== 单个任务状态 ====================

/**
 * 获取任务状态
 */
export function useTaskStatusQuery(taskId: string | undefined, options?: { enabled?: boolean }) {
  return useQuery({
    queryKey: analysisKeys.task(taskId || ''),
    queryFn: async () => {
      if (!taskId) throw new Error('Task ID is required')
      const response = await getTaskStatus(taskId)
      return transformTaskResponse(response)
    },
    enabled: !!taskId && (options?.enabled ?? true),
    // 运行中的任务每5秒刷新
    refetchInterval: (query) => {
      const data = query.state.data as AnalysisTask | undefined
      if (data?.status === 'running' || data?.status === 'pending') {
        return 5000
      }
      return false
    },
  })
}

// ==================== 任务结果 ====================

/**
 * 获取任务结果
 */
export function useTaskResultQuery(taskId: string | undefined, options?: { enabled?: boolean }) {
  return useQuery({
    queryKey: analysisKeys.taskResult(taskId || ''),
    queryFn: async () => {
      if (!taskId) throw new Error('Task ID is required')
      return getTaskResult(taskId)
    },
    enabled: !!taskId && (options?.enabled ?? true),
    // 结果不需要自动刷新
    staleTime: Infinity,
  })
}

// ==================== 历史记录 ====================

/**
 * 获取历史记录
 */
export function useHistoryQuery(params: HistoryQueryParams = {}) {
  // 默认包含报告数据以显示报告按钮
  const paramsWithReports = { ...params, include_reports: true }
  return useQuery({
    queryKey: analysisKeys.historyList(paramsWithReports),
    queryFn: () => getHistory(paramsWithReports),
    // 历史记录缓存时间较长
    staleTime: 10 * 60 * 1000,
  })
}

// ==================== Mutations ====================

/**
 * 启动分析任务
 */
export function useStartAnalysisMutation() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (request: StartAnalysisRequest) => startAnalysis(request),
    onSuccess: () => {
      // 刷新任务列表
      queryClient.invalidateQueries({ queryKey: analysisKeys.tasks() })
    },
  })
}

/**
 * 取消任务
 */
export function useCancelTaskMutation() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (taskId: string) => cancelTask(taskId),
    onSuccess: (_, taskId) => {
      // 刷新该任务状态和任务列表
      queryClient.invalidateQueries({ queryKey: analysisKeys.task(taskId) })
      queryClient.invalidateQueries({ queryKey: analysisKeys.tasks() })
    },
  })
}
