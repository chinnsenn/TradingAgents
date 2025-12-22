/**
 * 分析相关常量
 * 包含任务状态、分析阶段、分析师类型、LLM提供商、成本估算等
 */

import type { AnalystType, AnalysisStatus, AnalysisStage } from '@/types/analysis'

// ==================== 任务状态 ====================

export const ANALYSIS_STATUS = {
  PENDING: 'pending' as const,
  RUNNING: 'running' as const,
  SUCCESS: 'success' as const,
  FAILED: 'failed' as const,
  CANCELLED: 'cancelled' as const,
}

export const ANALYSIS_STATUS_LABELS = {
  [ANALYSIS_STATUS.PENDING]: '等待中',
  [ANALYSIS_STATUS.RUNNING]: '运行中',
  [ANALYSIS_STATUS.SUCCESS]: '成功',
  [ANALYSIS_STATUS.FAILED]: '失败',
  [ANALYSIS_STATUS.CANCELLED]: '已取消',
} as const

// ==================== 分析阶段 ====================

export const ANALYSIS_STAGES = {
  ANALYST_TEAM: 'analyst_team' as const,
  RESEARCH_TEAM: 'research_team' as const,
  TRADING_TEAM: 'trading_team' as const,
  RISK_MANAGEMENT: 'risk_management' as const,
  PORTFOLIO_MANAGEMENT: 'portfolio_management' as const,
} as const

// ==================== 分析师团队 ====================

export const ANALYST_TEAMS: { id: AnalystType; name: string; description: string }[] = [
  { id: 'market', name: '市场分析师', description: '技术分析和市场趋势' },
  { id: 'social', name: '社交情绪分析师', description: '社交媒体情绪分析' },
  { id: 'news', name: '新闻分析师', description: '新闻事件影响分析' },
  { id: 'fundamentals', name: '基本面分析师', description: '财务数据分析' },
]

// ==================== LLM 提供商 ====================

export const LLM_PROVIDERS = [
  { id: 'openai', name: 'OpenAI', models: ['GPT-4o', 'GPT-4o-mini'] },
  { id: 'anthropic', name: 'Anthropic', models: ['Claude-3.5-Sonnet', 'Claude-3-Haiku'] },
  { id: 'google', name: 'Google', models: ['Gemini-2.0-Pro', 'Gemini-2.0-Flash'] },
  { id: 'minimax', name: 'MiniMax', models: ['MiniMax-M1', 'abab6.5s'] },
  { id: 'ollama', name: 'Ollama (本地)', models: ['Llama-3.1', 'Qwen-3'] },
] as const

// ==================== 成本估算 ====================

export const COST_ESTIMATES: Record<number, number> = {
  1: 0.58,
  2: 1.23,
  3: 2.34,
  4: 4.12,
  5: 7.89,
}

// ==================== 日志级别 ====================

export const LOG_LEVELS = {
  INFO: 'info',
  WARNING: 'warning',
  ERROR: 'error',
  DEBUG: 'debug',
} as const

export const LOG_LEVEL_LABELS = {
  [LOG_LEVELS.INFO]: 'Info',
  [LOG_LEVELS.WARNING]: 'Warning',
  [LOG_LEVELS.ERROR]: 'Error',
  [LOG_LEVELS.DEBUG]: 'Debug',
} as const

// ==================== 默认配置 ====================

export const DEFAULT_CONFIG = {
  ticker: 'SPY',
  analysts: ['market', 'social', 'news', 'fundamentals'] as AnalystType[],
  research_depth: 3,
  llmProvider: 'openai',
} as const
