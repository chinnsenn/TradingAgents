/**
 * 分析任务 API 接口
 */

import { get, post, PaginatedResponse } from './client'
import type { AnalysisTask, HistoryRecord, AnalystType, AnalysisStage } from '@/types/analysis'

// ==================== 请求参数类型 ====================

/**
 * 启动分析请求参数
 */
export interface StartAnalysisRequest {
  ticker: string
  date: string
  analysts: AnalystType[]
  research_depth: number
}

/**
 * 任务列表查询参数
 */
export interface TasksQueryParams {
  page?: number
  limit?: number
  ticker?: string
  status?: string
  date_from?: string
  date_to?: string
}

/**
 * 历史记录查询参数
 */
export interface HistoryQueryParams {
  page?: number
  limit?: number
  ticker?: string
  status?: string
  date_from?: string
  date_to?: string
  include_reports?: boolean
}

// ==================== API 响应类型 ====================

/**
 * 分析任务响应（后端格式）
 */
export interface AnalysisTaskResponse {
  task_id: string
  config?: {
    ticker: string
    date: string
    analysts: string[]
    research_depth: number
  }
  status: string
  created_at: string
  updated_at?: string
  started_at?: string
  completed_at?: string
  progress?: number | null
  current_step?: string | null
  current_agent?: string | null
  recommendation?: string  // 最终交易建议
}

/**
 * 分析结果响应
 */
export interface AnalysisResultResponse {
  task_id: string
  ticker: string
  created_at: string
  summary: string
  recommendation: string
  risk_level: string
  confidence_score: number
  detailed_analysis: Record<string, unknown>
  financial_metrics: Record<string, unknown>
  technical_indicators: Record<string, unknown>
  market_sentiment: Record<string, unknown>
  news_analysis: Record<string, unknown>
  agents_results: Record<string, unknown>
}

/**
 * 取消任务响应
 */
export interface CancelTaskResponse {
  task_id: string
  cancelled: boolean
  status: string
  message: string
  cancelled_at: string
}

// ==================== API 方法 ====================

/**
 * 启动分析任务
 */
export async function startAnalysis(request: StartAnalysisRequest): Promise<AnalysisTaskResponse> {
  return post<AnalysisTaskResponse>('/api/v1/analysis/start', request)
}

/**
 * 获取任务状态
 */
export async function getTaskStatus(taskId: string): Promise<AnalysisTaskResponse> {
  return get<AnalysisTaskResponse>(`/api/v1/analysis/status/${taskId}`)
}

/**
 * 获取分析结果
 */
export async function getTaskResult(taskId: string): Promise<AnalysisResultResponse> {
  return get<AnalysisResultResponse>(`/api/v1/analysis/result/${taskId}`)
}

/**
 * 取消分析任务
 */
export async function cancelTask(taskId: string): Promise<CancelTaskResponse> {
  return post<CancelTaskResponse>(`/api/v1/analysis/stop/${taskId}`)
}

/**
 * 获取 WebSocket 连接令牌
 */
export async function getWebSocketToken(taskId: string): Promise<{ token: string }> {
  return get<{ token: string }>(`/api/v1/analysis/token/${taskId}`)
}

/**
 * 获取所有任务列表
 */
export async function getTasks(params?: TasksQueryParams): Promise<PaginatedResponse<AnalysisTaskResponse>> {
  return get<PaginatedResponse<AnalysisTaskResponse>>('/api/v1/analysis/tasks', params as Record<string, string | number | undefined>)
}

/**
 * 获取历史记录
 */
export async function getHistory(params?: HistoryQueryParams): Promise<PaginatedResponse<HistoryRecord>> {
  const response = await get<any>('/api/v1/analysis/history', params as Record<string, string | number | undefined>)

  // 如果包含报告数据，需要将 report_data 转换为 reports 格式
  if (params?.include_reports && response.data?.items) {
    response.data.items = response.data.items.map((item: any) => {
      // 如果后端返回了 report_data，将其转换为前端期望的 reports 格式
      if (item.report_data) {
        return {
          ...item,
          recommendation: item.recommendation || item.report_data.recommendation,  // 保留 recommendation 字段
          reports: {
            // 将后端的 report_data 映射到前端的 reports 格式
            market_report: item.report_data.detailed_analysis?.market_report || item.report_data.detailed_analysis || undefined,
            sentiment_report: item.report_data.market_sentiment || undefined,
            news_report: item.report_data.news_analysis || undefined,
            fundamentals_report: item.report_data.financial_metrics || undefined,
            investment_plan: item.report_data.investment_plan || undefined,
            trader_investment_plan: undefined, // 后端未提供此项
            final_trade_decision: item.recommendation || item.report_data.recommendation,  // 使用 recommendation 作为最终决策
          }
        }
      }
      return item
    })
  }

  return response as PaginatedResponse<HistoryRecord>
}

// ==================== 数据转换工具 ====================

/**
 * 验证任务响应数据的完整性
 */
export function validateTaskResponse(response: any): response is AnalysisTaskResponse {
  if (!response) {
    console.error('任务响应为空');
    return false;
  }

  // 验证必需字段
  const requiredFields = ['task_id', 'status', 'created_at'];
  for (const field of requiredFields) {
    if (!(field in response)) {
      console.error(`任务响应缺少必需字段: ${field}`);
      return false;
    }
  }

  // 验证字段类型
  if (typeof (response as AnalysisTaskResponse).task_id !== 'string') {
    console.error('任务ID必须是字符串');
    return false;
  }

  if (typeof (response as AnalysisTaskResponse).status !== 'string') {
    console.error('任务状态必须是字符串');
    return false;
  }

  if (response.progress !== undefined && response.progress !== null && typeof response.progress !== 'number') {
    console.error('任务进度必须是数字');
    return false;
  }

  return true;
}

/**
 * 将后端任务响应转换为前端任务格式
 */
export function transformTaskResponse(response: AnalysisTaskResponse): AnalysisTask {
  // 验证响应数据
  if (!validateTaskResponse(response)) {
    console.error('任务响应数据验证失败，使用默认值', response);
    // 返回默认值以避免应用崩溃
    return {
      id: (response as AnalysisTaskResponse).task_id || '',
      ticker: '',
      date: '',
      status: 'failed',
      progress: 0,
      createdAt: new Date().toISOString(),
      config: {
        ticker: '',
        date: '',
        analysts: [],
        researchDepth: 3,
        llmProvider: 'openai',
      },
    };
  }

  return {
    id: response.task_id,
    ticker: response.config?.ticker || '',
    date: response.config?.date || '',
    status: response.status as AnalysisTask['status'],
    progress: response.progress ?? getProgressByStatus(response.status),
    stage: response.current_step as AnalysisStage | undefined,
    currentAgent: response.current_agent || undefined,
    createdAt: response.created_at,
    startedAt: response.started_at,
    completedAt: response.completed_at,
    recommendation: response.recommendation,
    config: {
      ticker: response.config?.ticker || '',
      date: response.config?.date || '',
      analysts: (response.config?.analysts || []) as AnalystType[],
      researchDepth: response.config?.research_depth || 3,
      llmProvider: 'openai', // 默认值
    },
  }
}

/**
 * 根据状态获取进度百分比
 */
function getProgressByStatus(status: string): number {
  switch (status) {
    case 'pending':
      return 0
    case 'running':
      return 50
    case 'success':
      return 100
    case 'failed':
      return 100
    case 'cancelled':
      return 0
    default:
      return 0
  }
}
