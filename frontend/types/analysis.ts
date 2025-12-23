/**
 * 分析任务相关类型定义
 */

/**
 * 分析状态枚举
 */
export type AnalysisStatus = 'pending' | 'running' | 'success' | 'failed' | 'cancelled'

/**
 * 分析阶段枚举
 */
export type AnalysisStage =
  | 'analyst_team'
  | 'research_team'
  | 'trading_team'
  | 'risk_management'
  | 'portfolio_management'

/**
 * 分析师团队类型
 */
export type AnalystType = 'market' | 'social' | 'news' | 'fundamentals'

/**
 * 分析任务接口
 */
export interface AnalysisTask {
  id: string
  ticker: string
  date: string
  status: AnalysisStatus
  stage?: AnalysisStage
  progress: number
  currentAgent?: string
  createdAt: string
  startedAt?: string
  completedAt?: string
  config: AnalysisConfig
  summary?: string
  error?: string
  // 任务结果字段
  recommendation?: string  // 最终交易建议
  risk_level?: string      // 风险等级
  confidence_score?: number // 置信度
  detailed_analysis?: Record<string, unknown>  // 详细分析
  agents_results?: Record<string, unknown>     // 各智能体结果
  logs?: AnalysisLog[]      // 历史日志（任务完成后）
}

/**
 * 分析配置接口
 */
export interface AnalysisConfig {
  ticker: string
  date: string
  analysts: AnalystType[]
  researchDepth: number
  llmProvider: string
  estimatedCost?: number
}

/**
 * 分析报告接口
 */
export interface AnalysisReports {
  market_report?: string
  sentiment_report?: string
  news_report?: string
  fundamentals_report?: string
  investment_plan?: string
  trader_investment_plan?: string
  final_trade_decision?: string
}

/**
 * 历史分析记录接口
 */
export interface HistoryRecord {
  task_id: string
  ticker: string
  date: string
  created_at: string
  status: AnalysisStatus
  summary: string
  analysts: AnalystType[]
  research_depth: number
  recommendation?: string  // 最终交易建议
  reports?: AnalysisReports
}

/**
 * 最近分析记录接口（简化版）
 */
export interface RecentAnalysis {
  id: string
  ticker: string
  status: AnalysisStatus
  summary: string
  time: string
  date: string
}

/**
 * 分析进度接口
 */
export interface AnalysisProgress {
  taskId: string
  stage: AnalysisStage
  progress: number
  currentAgent: string
  agentStatus: string
}

/**
 * 实时日志接口
 */
export interface AnalysisLog {
  timestamp: string
  level: 'info' | 'warning' | 'error' | 'debug'
  agent: string
  content: string
  tool_call?: string
}

/**
 * 分析成本估算接口
 */
export interface CostEstimate {
  provider: string
  model: string
  estimatedTokens: number
  estimatedCost: number
  currency: string
}
