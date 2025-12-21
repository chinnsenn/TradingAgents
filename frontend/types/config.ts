/**
 * 配置相关类型定义
 */

/**
 * LLM 提供商类型
 */
export type LLMProvider = 'openai' | 'anthropic' | 'google' | 'openrouter' | 'ollama'

/**
 * LLM 模型接口
 */
export interface LLMModel {
  id: string
  name: string
  provider: LLMProvider
  description: string
  costLevel: 'low' | 'medium' | 'high'
  supportsStreaming: boolean
}

/**
 * LLM 提供商配置接口
 */
export interface LLMProviderConfig {
  provider: LLMProvider
  models: LLMModel[]
  apiKeyConfigured: boolean
  lastTested?: string
  testStatus?: 'success' | 'failed' | 'pending'
}

/**
 * 系统配置接口
 */
export interface SystemConfig {
  defaultTicker: string
  defaultResearchDepth: number
  theme: 'dark' | 'light' | 'system'
  language: 'zh-CN' | 'en-US'
  notifications: {
    email: boolean
    webhook: string
  }
}

/**
 * 成本控制配置接口
 */
export interface CostControlConfig {
  monthlyBudget: number
  warningThreshold: number
  hardLimit: boolean
  currentUsage: number
  remainingBudget: number
}

/**
 * 数据源配置接口
 */
export interface DataSourceConfig {
  primary: 'yahoo' | 'alpha_vantage' | 'iex_cloud'
  fallback: string[]
  updateFrequency: '1min' | '5min' | '15min'
  cacheTime: '5min' | '15min' | '1hour'
}

/**
 * 完整配置接口
 */
export interface AppConfig {
  system: SystemConfig
  llm: {
    providers: LLMProviderConfig[]
    selectedProvider: LLMProvider
    quickThinkModel: string
    deepThinkModel: string
  }
  costControl: CostControlConfig
  dataSource: DataSourceConfig
}
