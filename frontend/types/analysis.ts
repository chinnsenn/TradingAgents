/**
 * 分析任务相关类型定义
 */

// ==================== 基础枚举类型 ====================

/**
 * 分析状态枚举
 */
export type AnalysisStatus =
  | "pending"
  | "running"
  | "progress" // 🆕 添加 progress 状态（任务进行中）
  | "success"
  | "failed"
  | "cancelled";

/**
 * 分析阶段枚举
 */
export type AnalysisStage =
  | "analyst_team"
  | "research_team"
  | "trading_team"
  | "risk_management"
  | "portfolio_management";

/**
 * 分析师团队类型（短名称，用于配置）
 */
export type AnalystType = "market" | "social" | "news" | "fundamentals";

/**
 * Agent 名称类型（完整名称，用于状态映射）
 * 与 API 规范中的 AgentName 对应
 */
export type AgentName =
  // Analyst Team (分析师团队)
  | "Market Analyst"
  | "Social Analyst"
  | "News Analyst"
  | "Fundamentals Analyst"
  // Research Team (研究团队)
  | "Bull Researcher"
  | "Bear Researcher"
  | "Research Manager"
  // Trading Team (交易团队)
  | "Trader"
  // Risk Management Team (风险管理团队)
  | "Risky Analyst"
  | "Neutral Analyst"
  | "Safe Analyst"
  | "Risk Judge"
  // Portfolio Management Team (投资组合管理团队)
  | "Portfolio Manager";

/**
 * Agent 状态类型
 */
export type AgentStatus = "pending" | "in_progress" | "completed" | "failed";

/**
 * Agent 状态映射类型
 */
export type AgentStatusMap = Record<AgentName, AgentStatus>;

// ==================== 任务进度类型 ====================

/**
 * 任务进度接口
 * 与 API 规范中的 TaskProgress 对应
 * agent_status 使用 Partial 类型，支持 WebSocket 增量更新
 */
export interface TaskProgress {
  stage: AnalysisStage;
  progress: number;
  current_step?: string;
  agent_status: Partial<AgentStatusMap>;
}

/**
 * 分析进度接口（前端组件使用，兼容旧名称）
 * 注意：agentStatus 字段是字符串描述，不是完整的 AgentStatusMap
 */
export interface AnalysisProgress {
  taskId: string;
  stage: AnalysisStage;
  progress: number;
  currentAgent: string;
  agentStatus: string;
}

// ==================== 辩论状态类型 ====================

/**
 * 投资辩论状态接口
 * 与 API 规范中的 investment_debate_state 对应
 */
export interface InvestmentDebateState {
  bull_history: string;
  bear_history: string;
  history: string;
  current_response: string;
  judge_decision: string;
  count: number;
}

/**
 * 风险辩论状态接口
 * 与 API 规范中的 risk_debate_state 对应
 */
export interface RiskDebateState {
  risky_history: string;
  safe_history: string;
  neutral_history: string;
  history: string;
  latest_speaker: string;
  current_risky_response: string;
  judge_decision: string;
  count: number;
}

/**
 * 聊天消息接口
 * 与 API 规范中的 messages 数组元素对应
 */
export interface ChatMessage {
  role: "user" | "assistant" | "system";
  content: string;
}

// ==================== 分析报告类型 ====================

/**
 * 分析报告接口
 * 与 API 规范中的 AnalysisReports 对应
 */
export interface AnalysisReports {
  market_report?: string;
  sentiment_report?: string;
  news_report?: string;
  fundamentals_report?: string;
  investment_plan?: string;
  trader_investment_plan?: string;
  final_trade_decision?: string;
}

/**
 * 历史记录项接口（前端组件使用，包含报告数据）
 */
export interface HistoryRecord {
  task_id: string;
  ticker: string;
  date: string;
  created_at: string;
  status: AnalysisStatus;
  summary: string;
  recommendation?: string;
  analysts: AnalystType[];
  research_depth: number;
  reports?: AnalysisReports;
}

// ==================== 任务配置类型 ====================

/**
 * 分析配置接口
 * 与 API 规范中的 AnalysisConfig 对应，扩展包含前端使用的字段
 */
export interface AnalysisConfig {
  ticker: string;
  date: string;
  analysts: AnalystType[];
  research_depth: number;
  // 前端扩展字段（驼峰命名）
  researchDepth?: number;
  llmProvider?: string;
  estimatedCost?: number;
}

// ==================== 实时日志类型 ====================

/**
 * 实时日志接口
 */
export interface AnalysisLog {
  timestamp: string;
  level: "info" | "warning" | "error" | "debug";
  agent: string;
  content: string;
  tool_call?: string;
}

// ==================== 前端内部使用类型 ====================

/**
 * 分析任务接口（前端内部使用）
 */
export interface AnalysisTask {
  id: string;
  ticker: string;
  date: string;
  status: AnalysisStatus;
  stage?: AnalysisStage;
  progress: number;
  currentAgent?: string;
  createdAt: string;
  startedAt?: string;
  completedAt?: string;
  config: AnalysisConfig;
  summary?: string;
  error?: string;
  recommendation?: string;
  risk_level?: string;
  confidence_score?: number;
  detailed_analysis?: Record<string, unknown>;
  agents_results?: Record<string, unknown>;
  logs?: AnalysisLog[];
  // 任务进度详情（从 API 的 progress 字段转换而来）
  progressDetail?: TaskProgress | null;
}

/**
 * 最近分析记录接口（简化版，用于 Dashboard）
 */
export interface RecentAnalysis {
  id: string;
  ticker: string;
  status: AnalysisStatus;
  summary: string;
  time: string;
  date: string;
}

// ==================== API 响应类型 ====================

/**
 * 分析任务响应接口
 * 与 API 规范中的分析任务状态响应对应
 */
export interface AnalysisTaskResponse {
  task_id: string;
  config?: {
    ticker: string;
    date: string;
    analysts: string[];
    research_depth: number;
    llm_provider?: string;
    estimated_cost?: string;
  };
  status: string;
  created_at: string;
  updated_at?: string;
  started_at?: string;
  completed_at?: string;
  progress?: TaskProgress | null;
  current_step?: string | null;
  current_agent?: string | null;
  recommendation?: string;
  request_params?: Record<string, unknown> | null;
}

/**
 * 分析结果响应接口
 * 与 API 规范中的获取分析结果响应对应
 */
export interface AnalysisResultResponse {
  task_id: string;
  status: string;
  completed_at?: string;
  final_decision?: string;
  final_trade_decision?: string;
  summary?: string;
  recommendation?: string;
  risk_level?: string;
  confidence_score?: number;
  company_of_interest?: string;
  trade_date?: string;
  market_report?: string;
  sentiment_report?: string;
  news_report?: string;
  fundamentals_report?: string;
  investment_plan?: string;
  trader_investment_plan?: string;
  investment_debate_state?: InvestmentDebateState;
  risk_debate_state?: RiskDebateState;
  messages?: ChatMessage[];
  created_at: string;
}

/**
 * 历史记录项接口
 * 与 API 规范中的 HistoryItem 对应
 */
export interface HistoryItem {
  task_id: string;
  ticker: string;
  date: string;
  created_at: string;
  status: AnalysisStatus;
  summary: string;
  recommendation?: string;
  analysts: AnalystType[];
  research_depth: number;
}

// ==================== 成本估算类型 ====================

/**
 * 分析成本估算接口
 */
export interface CostEstimate {
  provider: string;
  model: string;
  estimatedTokens: number;
  estimatedCost: number;
  currency: string;
}

// ==================== 新增：Agent 进度类型 ====================

/**
 * 单个 Agent 进度项
 */
export interface AgentProgressItem {
  name: AgentName;
  status: AgentStatus;
  progress: number;
  icon?: string;
}

/**
 * Agent 进度网格数据
 */
export interface AgentProgressGrid {
  agents: AgentProgressItem[];
  totalCompleted: number;
  totalCount: number;
}

// ==================== 新增：辩论历史类型 ====================

/**
 * 辩论历史项
 */
export interface DebateHistoryItem {
  speaker: string;
  content: string;
  timestamp?: string;
}

/**
 * 辩论面板数据
 */
export interface DebatePanelData {
  investment?: {
    bull: DebateHistoryItem[];
    bear: DebateHistoryItem[];
    judge: string;
    count: number;
  };
  risk?: {
    risky: DebateHistoryItem[];
    safe: DebateHistoryItem[];
    neutral: DebateHistoryItem[];
    judge: string;
    count: number;
  };
}

// ==================== 新增：报告类型 ====================

/**
 * 单个报告项
 */
export interface ReportItem {
  type: string;
  title: string;
  content: string;
}

/**
 * 报告面板数据
 */
export interface ReportsPanelData {
  reports: ReportItem[];
}

// ==================== 新增：消息历史类型 ====================

/**
 * 消息面板数据
 */
export interface MessagesPanelData {
  messages: ChatMessage[];
}

// ==================== 新增：任务统计类型 ====================

/**
 * 任务统计信息
 */
export interface TaskStats {
  startedAt?: string;
  completedAt?: string;
  duration?: string;
  estimatedCost?: number;
  config?: AnalysisConfig;
}
